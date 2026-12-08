import { blocks } from '../schema';
import { planSync, type RemoteComponent } from '../schema-sync';
import type { MapiClient } from '../mapi';

/** Blocks every new Storyblok space starts with. The site doesn't use them. */
export const DEMO_COMPONENTS = ['grid', 'feature', 'teaser'] as const;

/** Rebuild the site on these story events (Storyblok has no "saved" event). */
export const REBUILD_EVENTS = ['story.published', 'story.unpublished', 'story.deleted', 'story.moved'] as const;

type Log = (line: string) => void;

export async function syncSchema(client: MapiClient, { dryRun = false, log = () => {} }: { dryRun?: boolean; log?: Log } = {}) {
  const { components } = await client.get<{ components: RemoteComponent[] }>('/components');
  const plan = planSync(blocks, components);
  if (!dryRun) {
    for (const component of plan.create) {
      await client.post('/components', { component });
      log(`  Created block ${component.name}`);
    }
    for (const component of plan.update) {
      await client.put(`/components/${component.id}`, { component });
      log(`  Updated block ${component.name}`);
    }
  }
  return plan;
}

/** Removes the demo blocks. Run after the import, once no story uses them. */
export async function removeDemoComponents(client: MapiClient, { dryRun = false } = {}): Promise<string[]> {
  const { components } = await client.get<{ components: RemoteComponent[] }>('/components');
  const demo = components.filter((component) => (DEMO_COMPONENTS as readonly string[]).includes(component.name) && component.id);
  if (!dryRun) {
    for (const component of demo) await client.delete(`/components/${component.id}`);
  }
  return demo.map((component) => component.name);
}

type ApiKey = { id: number; access: 'public' | 'private' | string; name?: string; token: string };

export type AccessTokens = { publicToken?: string; previewToken?: string; created: string[] };

/** Makes sure the space has one public token (live site) and one preview token (drafts). */
export async function ensureAccessTokens(client: MapiClient, { dryRun = false } = {}): Promise<AccessTokens> {
  const { api_keys: keys = [] } = await client.get<{ api_keys?: ApiKey[] }>('/api_keys');
  const result: AccessTokens = {
    publicToken: keys.find((key) => key.access === 'public')?.token,
    previewToken: keys.find((key) => key.access === 'private')?.token,
    created: [],
  };

  const wanted = [
    { access: 'public', name: 'Live website (published content)', field: 'publicToken' },
    { access: 'private', name: 'Preview website (drafts)', field: 'previewToken' },
  ] as const;

  for (const { access, name, field } of wanted) {
    if (result[field]) continue;
    result.created.push(name);
    if (dryRun) continue;
    const { api_key } = await client.post<{ api_key: ApiKey }>('/api_keys', { api_key: { access, name } });
    result[field] = api_key.token;
  }
  return result;
}

/** Sets the page the visual editor opens beside each story. */
export async function setPreviewUrl(client: MapiClient, url: string, { dryRun = false } = {}): Promise<void> {
  if (!dryRun) await client.put('', { space: { domain: url.endsWith('/') ? url : `${url}/` } });
}

type Webhook = { id: number; name: string; endpoint: string };

/** One webhook per Cloudflare deploy hook. Updates a webhook of the same name if its URL changed. */
export async function ensureWebhooks(
  client: MapiClient,
  hooks: readonly { name: string; endpoint: string }[],
  { dryRun = false } = {},
): Promise<{ created: string[]; updated: string[]; unchanged: string[] }> {
  const result = { created: [] as string[], updated: [] as string[], unchanged: [] as string[] };
  const { webhook_endpoints: existing = [] } = await client.get<{ webhook_endpoints?: Webhook[] }>('/webhook_endpoints');

  for (const hook of hooks) {
    const sameName = existing.find((webhook) => webhook.name === hook.name);
    if (existing.some((webhook) => webhook.endpoint === hook.endpoint)) {
      result.unchanged.push(hook.name);
      continue;
    }
    const webhook_endpoint = { name: hook.name, endpoint: hook.endpoint, actions: [...REBUILD_EVENTS], activated: true };
    if (sameName) {
      result.updated.push(hook.name);
      if (!dryRun) await client.put(`/webhook_endpoints/${sameName.id}`, { webhook_endpoint });
    } else {
      result.created.push(hook.name);
      if (!dryRun) await client.post('/webhook_endpoints', { webhook_endpoint });
    }
  }
  return result;
}
