import { describe, expect, it, vi } from 'vitest';
import { InMemorySource, StoryblokCdnSource } from '@/lib/storyblok/content-source';
import type { Story } from '@/lib/storyblok/types';

const storyAt = (fullSlug: string, id = 1): Story =>
  ({ id, uuid: `u${id}`, name: fullSlug, slug: fullSlug, full_slug: fullSlug, content: { _uid: 'x', component: 'page' } }) as Story;

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json', ...init.headers }, ...init });

const source = (fetchFn: typeof fetch, perPage = 100) =>
  new StoryblokCdnSource({ apiBase: 'https://cdn.test/v2/cdn', accessToken: 'secret-token', version: 'published', fetchFn, perPage });

describe('StoryblokCdnSource', () => {
  it('requests a story by slug with the token and version', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(json({ story: storyAt('blog/my-post') }));

    const story = await source(fetchFn).getStory('/blog/my-post/');

    expect(story?.full_slug).toBe('blog/my-post');
    const url = new URL(String(fetchFn.mock.calls[0]![0]));
    expect(url.pathname).toBe('/v2/cdn/stories/blog/my-post');
    expect(url.searchParams.get('token')).toBe('secret-token');
    expect(url.searchParams.get('version')).toBe('published');
  });

  it('returns null for a missing story instead of failing the build', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 404 }));
    await expect(source(fetchFn).getStory('missing')).resolves.toBeNull();
  });

  it('follows pagination until every story is loaded', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ stories: [storyAt('a', 1), storyAt('b', 2)] }, { headers: { total: '3' } }))
      .mockResolvedValueOnce(json({ stories: [storyAt('c', 3)] }, { headers: { total: '3' } }));

    const stories = await source(fetchFn, 2).listStories();

    expect(stories.map((story) => story.full_slug)).toEqual(['a', 'b', 'c']);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(new URL(String(fetchFn.mock.calls[1]![0])).searchParams.get('page')).toBe('2');
  });

  it('fails loudly on API errors without leaking the token', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response('nope', { status: 401, statusText: 'Unauthorized' }));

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
