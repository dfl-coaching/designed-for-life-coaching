import { describe, expect, it } from 'vitest';
import { resolveLink, segmentsToSlug, slugToSegments, storyPath, toPostSummaries } from '@/lib/storyblok/routes';
import type { Story } from '@/lib/storyblok/types';

describe('slug mapping', () => {
  it.each([
    ['home', [], '/'],
    ['about', ['about'], '/about/'],
    ['blog/', ['blog'], '/blog/'],
    ['blog/my-post', ['blog', 'my-post'], '/blog/my-post/'],
  ])('maps %s to segments %j and path %s', (fullSlug, segments, path) => {
    expect(slugToSegments(fullSlug)).toEqual(segments);
    expect(storyPath(fullSlug)).toBe(path);
  });

  it('maps an empty route back to the home story', () => {
    expect(segmentsToSlug(undefined)).toBe('home');
    expect(segmentsToSlug([])).toBe('home');
    expect(segmentsToSlug(['blog', 'my-post'])).toBe('blog/my-post');
  });
});

describe('resolveLink', () => {
  it('turns internal story links into site paths, keeping anchors', () => {
    expect(resolveLink({ linktype: 'story', cached_url: 'coaching', anchor: 'pricing' })).toEqual({
      href: '/coaching/#pricing',
      external: false,
    });
  });

  it('points links to the home story at the site root', () => {
    expect(resolveLink({ linktype: 'story', cached_url: 'home' })?.href).toBe('/');
  });

  it('marks absolute URLs as external', () => {
    expect(resolveLink({ linktype: 'url', url: 'https://instagram.com/x' })).toEqual({
      href: 'https://instagram.com/x',
      external: true,
    });
  });

  it('builds mailto links', () => {
    expect(resolveLink({ linktype: 'email', email: 'hello@example.com' })?.href).toBe('mailto:hello@example.com');
  });

  it.each([undefined, { linktype: 'story' as const, cached_url: '' }, { linktype: 'url' as const, url: '' }])(
    'returns null for an empty link (%j) so no broken button is rendered',
    (link) => {
      expect(resolveLink(link)).toBeNull();
    },
  );
});

describe('toPostSummaries', () => {
  const post = (slug: string, publishedOn: string, title = slug): Story =>
    ({
      id: 1,
      uuid: slug,
      name: title,
      slug,
      full_slug: `blog/${slug}`,
      first_published_at: null,
      published_at: null,
      content: { _uid: slug, component: 'post', title, published_on: publishedOn, body: { type: 'doc' } },
    }) as unknown as Story;

  it('keeps only posts, newest first', () => {
    const page = { ...post('x', ''), content: { _uid: 'p', component: 'page' } } as unknown as Story;
    const summaries = toPostSummaries([post('older', '2026-01-01 08:00'), page, post('newer', '2026-06-01 08:00')]);

    expect(summaries.map((summary) => summary.href)).toEqual(['/blog/newer/', '/blog/older/']);
  });
});
