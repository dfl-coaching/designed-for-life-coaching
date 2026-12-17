import { describe, expect, it, vi } from 'vitest';
import { InMemorySource, StoryblokCdnSource } from '@/lib/storyblok/content-source';
import type { Story } from '@/lib/storyblok/types';

const storyAt = (fullSlug: string, id = 1): Story =>
  ({ id, uuid: `u${id}`, name: fullSlug, slug: fullSlug, full_slug: fullSlug, content: { _uid: 'x', component: 'page' } }) as Story;

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json', ...init.headers }, ...init });

const source = (fetchFn: typeof fetch, perPage = 100) =>
  new StoryblokCdnSource({ apiBase: 'https://cdn.test/v2/cdn', accessToken: 'secret-token', version: 'published', fetchFn, perPage });

/** A fake content API: answers the space version lookup, then hands story requests to `stories`. */
const api = (stories: (url: URL) => Response, version: number | null = 1765980000) =>
  vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/spaces/me')) return version === null ? new Response('down', { status: 500 }) : json({ space: { version } });
    return stories(url);
  });

const storyCalls = (fetchFn: ReturnType<typeof api>) =>
  fetchFn.mock.calls.map(([input, init]) => ({ url: new URL(String(input)), init })).filter(({ url }) => !url.pathname.endsWith('/spaces/me'));

describe('StoryblokCdnSource', () => {
  it('requests a story by slug with the token, version and current content version', async () => {
    const fetchFn = api(() => json({ story: storyAt('blog/my-post') }));

    const story = await source(fetchFn).getStory('/blog/my-post/');

    expect(story?.full_slug).toBe('blog/my-post');
    const url = storyCalls(fetchFn)[0]!.url;
    expect(url.pathname).toBe('/v2/cdn/stories/blog/my-post');
    expect(url.searchParams.get('token')).toBe('secret-token');
    expect(url.searchParams.get('version')).toBe('published');
    expect(url.searchParams.get('cv')).toBe('1765980000');
  });

  it('never forces no-store, which breaks the static export', async () => {
    const fetchFn = api(() => json({ story: storyAt('home') }));
    await source(fetchFn).getStory('home');
    for (const [, init] of fetchFn.mock.calls) expect(init?.cache).toBeUndefined();
  });

  it('looks up the content version once per build, not per request', async () => {
    const fetchFn = api(() => json({ story: storyAt('home') }));
    const cdn = source(fetchFn);
    await cdn.getStory('home');
    await cdn.getStory('about');
    expect(fetchFn.mock.calls.filter(([input]) => String(input).includes('/spaces/me'))).toHaveLength(1);
  });

  it('still builds if the version lookup fails, just without cv', async () => {
    const fetchFn = api(() => json({ story: storyAt('home') }), null);
    await expect(source(fetchFn).getStory('home')).resolves.toMatchObject({ full_slug: 'home' });
    expect(storyCalls(fetchFn)[0]!.url.searchParams.has('cv')).toBe(false);
  });

  it('returns null for a missing story instead of failing the build', async () => {
    const fetchFn = api(() => new Response('{}', { status: 404 }));
    await expect(source(fetchFn).getStory('missing')).resolves.toBeNull();
  });

  it('follows pagination until every story is loaded', async () => {
    const fetchFn = api((url) =>
      url.searchParams.get('page') === '1'
        ? json({ stories: [storyAt('a', 1), storyAt('b', 2)] }, { headers: { total: '3' } })
        : json({ stories: [storyAt('c', 3)] }, { headers: { total: '3' } }),
    );

    const stories = await source(fetchFn, 2).listStories();

    expect(stories.map((story) => story.full_slug)).toEqual(['a', 'b', 'c']);
    expect(storyCalls(fetchFn)).toHaveLength(2);
    expect(storyCalls(fetchFn)[1]!.url.searchParams.get('page')).toBe('2');
  });

  it('fails loudly on API errors without leaking the token', async () => {
    const fetchFn = api(() => new Response('nope', { status: 401, statusText: 'Unauthorized' }));

    const error = await source(fetchFn).listStories().catch((caught: Error) => caught);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('401');
    expect((error as Error).message).not.toContain('secret-token');
  });
});

describe('InMemorySource', () => {
  it('matches slugs regardless of leading or trailing slashes', async () => {
    const memory = new InMemorySource([storyAt('blog/')]);
    await expect(memory.getStory('blog')).resolves.toMatchObject({ full_slug: 'blog/' });
    await expect(memory.getStory('nope')).resolves.toBeNull();
  });
});
