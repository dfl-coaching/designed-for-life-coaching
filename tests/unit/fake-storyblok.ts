import type { FetchLike } from '@/lib/storyblok/mapi';

/** A 2×3 PNG, so the image migration has real bytes to measure. */
export const TINY_PNG = Uint8Array.from(
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAYAAAC56t6BAAAAEUlEQVR4nGNgYGD4z8DAwMAAAA0AAQDT3W7YAAAAAElFTkSuQmCC', 'base64'),
);

type Json = Record<string, unknown>;
type StoryRecord = Json & { id: number; uuid: string; full_slug: string; slug: string; parent_id: number; is_folder: boolean; is_startpage: boolean; published: boolean };

/**
 * An in-memory stand-in for the parts of Storyblok's Management API and asset storage the
 * setup uses. It records every call so tests can check what was sent.
 */
export class FakeStoryblok {
  readonly calls: { method: string; path: string; body?: Json }[] = [];
  readonly stories: StoryRecord[] = [];
  readonly assets: { id: number; filename: string }[] = [];
  readonly components: Json[] = [];
  readonly apiKeys: Json[] = [];
  readonly webhooks: Json[] = [];
  readonly uploads: string[] = [];
  space: Json = { name: 'Designed For Life', domain: '' };
  /** Respond 429 to this many Management API calls first. */
  rateLimitNext = 0;
  /** Management API paths that refuse a restricted personal token, as Storyblok does. */
  readonly forbidden = new Set<string>();
  /** WordPress images that answer 404. */
  readonly missingImages = new Set<string>();
  private nextId = 1000;

  readonly fetch: FetchLike = async (input, init = {}) => {
    const url = new URL(input);
    const method = init.method ?? 'GET';

    if (url.hostname.endsWith('designedforlifecoaching.com')) {
      return this.missingImages.has(input) ? new Response('gone', { status: 404 }) : new Response(TINY_PNG, { headers: { 'content-type': 'image/png' } });
    }
    if (url.hostname === 's3.example.test') {
      const form = init.body as FormData;
      this.uploads.push(String(form.get('key')));
      return new Response(null, { status: 204 });
    }

    const path = url.pathname.replace(/^\/v1\/spaces\/\d+/, '');
    const body = init.body ? (JSON.parse(String(init.body)) as Json) : undefined;
    this.calls.push({ method, path, ...(body && { body }) });
    if (this.forbidden.has(`${method} ${path}`)) {
      return new Response(JSON.stringify({ error: 'This endpoint does not support this token type' }), { status: 403 });
    }
    if (this.rateLimitNext > 0) {
      this.rateLimitNext--;
      return new Response('slow down', { status: 429 });
    }
    return this.route(method, path, url.searchParams, body);
  };

  private route(method: string, path: string, query: URLSearchParams, body?: Json): Response {
    const page = Number(query.get('page') ?? 1);
    const paged = <T>(items: T[]) => items.slice((page - 1) * 100, page * 100);

    if (method === 'GET' && path === '') return json({ space: this.space });
    if (method === 'PUT' && path === '') {
      this.space = { ...this.space, ...(body!.space as Json) };
      return json({ space: this.space });
    }

    if (method === 'GET' && path === '/components') return json({ components: this.components });
    if (method === 'POST' && path === '/components') return json({ component: this.add(this.components, body!.component as Json) });
    if (method === 'PUT' && path.startsWith('/components/')) return json({ component: body!.component });
    if (method === 'DELETE' && path.startsWith('/components/')) {
      this.remove(this.components, path);
      return json({});
    }

    if (method === 'GET' && path === '/api_keys') return json({ api_keys: this.apiKeys });
    if (method === 'POST' && path === '/api_keys') {
      const key = this.add(this.apiKeys, { ...(body!.api_key as Json), token: `token-${this.nextId}` });
      return json({ api_key: key });
    }

    if (method === 'GET' && path === '/assets') return json({ assets: paged(this.assets) });
    if (method === 'POST' && path === '/assets') {
      const id = this.nextId++;
      const key = `f/123/${String(body!.size)}/hash${id}/${String(body!.filename)}`;
      this.assets.push({ id, filename: `https://a.storyblok.com/${key}` });
      return json({ id, post_url: 'https://s3.example.test/upload', fields: { key, policy: 'signed' } });
    }
    if (method === 'GET' && /^\/assets\/\d+\/finish_upload$/.test(path)) return json({ asset: {} });

    if (method === 'GET' && path === '/stories') return json({ stories: paged(this.stories) });
    try {
      if (method === 'POST' && path === '/stories') return json({ story: this.saveStory(body!) });
      if (method === 'PUT' && path.startsWith('/stories/')) return json({ story: this.saveStory(body!, Number(path.split('/')[2])) });
    } catch (error) {
      if (error instanceof InvalidStory) return new Response(JSON.stringify({ content: ['The value of the field seo_title must not exceed 60 characters'] }), { status: 422 });
      throw error;
    }

    if (method === 'GET' && path === '/webhook_endpoints') return json({ webhook_endpoints: this.webhooks });
    if (method === 'POST' && path === '/webhook_endpoints') return json({ webhook_endpoint: this.add(this.webhooks, body!.webhook_endpoint as Json) });
    if (method === 'PUT' && path.startsWith('/webhook_endpoints/')) {
      const hook = this.webhooks.find((item) => item.id === Number(path.split('/')[2]))!;
      Object.assign(hook, body!.webhook_endpoint);
      return json({ webhook_endpoint: hook });
    }

    return new Response(`no route for ${method} ${path}`, { status: 404 });
  }

  /** Story slugs Storyblok refuses with 422, as it does for a field over its limit. */
  readonly invalidSlugs = new Set<string>();

  private saveStory(body: Json, id?: number): StoryRecord {
    const input = body.story as Json;
    if (this.invalidSlugs.has(String(input.slug))) throw new InvalidStory();
    const existing = id ? this.stories.find((story) => story.id === id) : undefined;
    const merged = { ...existing, ...input } as Json;
    const parent = this.stories.find((story) => story.id === merged.parent_id);
    const slug = String(merged.slug);
    const full_slug = merged.is_startpage ? `${parent!.full_slug}/` : parent ? `${parent.full_slug}/${slug}` : slug;
    const record = {
      ...merged,
      id: existing?.id ?? this.nextId++,
      uuid: existing?.uuid ?? `uuid-${slug}${merged.is_startpage ? '-start' : ''}`,
      full_slug,
      slug,
      parent_id: Number(merged.parent_id ?? 0),
      is_folder: Boolean(merged.is_folder),
      is_startpage: Boolean(merged.is_startpage),
      published: body.publish === 1 || Boolean(existing?.published),
    } as StoryRecord;
    if (existing) Object.assign(existing, record);
    else this.stories.push(record);
    return record;
  }

  story(fullSlug: string): StoryRecord | undefined {
    return this.stories.find((story) => story.full_slug === fullSlug && !story.is_folder);
  }

  private add(list: Json[], item: Json): Json {
    const record = { ...item, id: this.nextId++ };
    list.push(record);
    return record;
  }

  private remove(list: Json[], path: string): void {
    const id = Number(path.split('/').pop());
    list.splice(
      list.findIndex((item) => item.id === id),
      1,
    );
  }
}

class InvalidStory extends Error {}

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
}
