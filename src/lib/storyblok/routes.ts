import { isWhatsAppLink, whatsappUrl } from '@/lib/whatsapp';
import type { MultiLink, PostStory, PostSummary, Story } from './types';

export const HOME_SLUG = 'home';
export const SITE_CONFIG_SLUG = 'site-settings';

const ROUTABLE_CONTENT_TYPES = new Set(['page', 'post']);

/** "home" → [], "blog/" → ["blog"], "blog/my-post" → ["blog", "my-post"] */
export function slugToSegments(fullSlug: string): string[] {
  const segments = fullSlug.split('/').filter(Boolean);
  return segments.length === 1 && segments[0] === HOME_SLUG ? [] : segments;
}

/** The inverse of slugToSegments. Folder start pages resolve through Storyblok's own fallback. */
export function segmentsToSlug(segments: readonly string[] | undefined): string {
  return segments && segments.length > 0 ? segments.join('/') : HOME_SLUG;
}

/** Site paths always end with a slash to match the static export's folder/index.html layout. */
export function storyPath(fullSlug: string): string {
  const segments = slugToSegments(fullSlug);
  return segments.length === 0 ? '/' : `/${segments.join('/')}/`;
}

export function isRoutable(story: Story): boolean {
  return ROUTABLE_CONTENT_TYPES.has(story.content.component);
}

export function isPost(story: Story): story is PostStory {
  return story.content.component === 'post';
}

/** Newest first. Posts without a date sink to the bottom rather than breaking the build. */
export function toPostSummaries(stories: readonly Story[]): PostSummary[] {
  return stories
    .filter(isPost)
    .map((story) => ({
      title: story.content.title || story.name,
      excerpt: story.content.excerpt || undefined,
      href: storyPath(story.full_slug),
      publishedOn: story.content.published_on || story.first_published_at || '',
      coverImage: story.content.cover_image?.filename ? story.content.cover_image : undefined,
    }))
    .sort((a, b) => b.publishedOn.localeCompare(a.publishedOn));
}

export type ResolvedLink = { href: string; external: boolean };

/** Turns a Storyblok link field into an href. Returns null for empty links so callers can skip rendering. */
export function resolveLink(link: MultiLink | undefined): ResolvedLink | null {
  if (!link) return null;

  switch (link.linktype) {
    case 'story': {
      if (!link.cached_url) return null;
      const anchor = link.anchor ? `#${link.anchor}` : '';
      return { href: `${storyPath(link.cached_url)}${anchor}`, external: false };
    }
    case 'email': {
      const email = link.email || link.url;
      return email ? { href: `mailto:${email}`, external: true } : null;
    }
    case 'url':
    case 'asset': {
      const url = link.url || link.cached_url;
      if (!url) return null;
      // WhatsApp links always use the number and message set in src/lib/whatsapp.ts.
      if (isWhatsAppLink(url)) return { href: whatsappUrl(), external: true };
      return { href: url, external: /^https?:\/\//.test(url) };
    }
    default:
      return null;
  }
}
