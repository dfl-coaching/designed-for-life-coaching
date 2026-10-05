/**
 * Pushes the block library in src/lib/storyblok/schema.ts to the Storyblok space.
 *
 *   npm run schema:diff   # show what would change
 *   npm run schema:push   # apply it
 *
 * Needs STORYBLOK_SPACE_ID and STORYBLOK_MANAGEMENT_TOKEN (a personal access token
 * from Storyblok: My account > Personal access tokens). Never commit either.
 */
import { blocks } from '../src/lib/storyblok/schema';
import { planSync, type RemoteComponent } from '../src/lib/storyblok/schema-sync';

const MAPI_BASE = process.env.STORYBLOK_MAPI_BASE ?? 'https://mapi.storyblok.com/v1';

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const spaceId = requireEnv('STORYBLOK_SPACE_ID');
  const token = requireEnv('STORYBLOK_MANAGEMENT_TOKEN');

  const api = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const response = await fetch(`${MAPI_BASE}/spaces/${spaceId}${path}`, {
      ...init,
      headers: { Authorization: token, 'Content-Type': 'application/json', ...init.headers },
    });
    if (!response.ok) {
      throw new Error(`${init.method ?? 'GET'} ${path} failed: ${response.status} ${await response.text()}`);
    }
    return (await response.json()) as T;
  };

  const { components } = await api<{ components: RemoteComponent[] }>('/components/');
  const plan = planSync(blocks, components);

  console.log(`Create:    ${names(plan.create)}`);
  console.log(`Update:    ${names(plan.update)}`);
  console.log(`Unchanged: ${plan.unchanged.join(', ') || 'none'}`);
  if (plan.unmanaged.length > 0) {
    console.log(`Not in code (left alone): ${plan.unmanaged.join(', ')}`);
  }

  if (dryRun) {
    console.log('\nDry run: nothing was changed.');
    return;
  }

  // Sequential on purpose: the Management API rate-limits bursts on the free plan.
  for (const component of plan.create) {
    await api('/components/', { method: 'POST', body: JSON.stringify({ component }) });
    console.log(`Created ${component.name}`);
  }
  for (const component of plan.update) {
    await api(`/components/${component.id}`, { method: 'PUT', body: JSON.stringify({ component }) });
    console.log(`Updated ${component.name}`);
  }
  console.log('\nSchema is in sync.');
}

function names(components: readonly RemoteComponent[]): string {
  return components.map((component) => component.name).join(', ') || 'none';
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See .env.example.`);
  return value;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
