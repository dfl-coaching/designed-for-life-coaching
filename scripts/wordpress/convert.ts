import { decode, htmlToRichText } from './html-to-richtext';
import type { WxrItem } from './wxr';

const OLD_HOSTS = /^https?:\/\/(www\.)?designedforlifecoaching\.com/i;
export const CANONICAL_ORIGIN = 'https://www.designedforlifecoaching.com';

/**
 * Where old WordPress page URLs live on the new site. Posts move under /blog/.
 * Keep in sync with the curated pages in fixtures/pages.json.
 */
export const PAGE_REDIRECTS: Record<string, string> = {
  '/home-2/': '/',
  '/about-2/': '/about/',
  '/about-us/': '/about/',
  '/services/': '/coaching/',
  '/portfolio/': '/client-stories/',
  '/health/': '/about/#values',
  '/values/': '/about/#values',
  '/contact-me/': '/contact/',
  '/courses/': '/coaching/',
  '/shape-up-and-shine/': '/coaching/',
  '/discovery-call/': '/contact/',
  '/confirm-email/': '/',
  '/shop/': '/',
  '/checkout/': '/',
  '/customer-dashboard/': '/',
  '/terms-conditions/': '/privacy-policy/',
  '/affiliate-disclosure/': '/privacy-policy/',
};

type Story = {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  full_slug: string;
  first_published_at: string;
  published_at: string;
  content: Record<string, unknown>;
};

export type ImportResult = { posts: Story[]; redirects: string[] };

export function convertExport(items: readonly WxrItem[]): ImportResult {
  const attachments = new Map(items.filter((item) => item.type === 'attachment').map((item) => [item.id, item]));
  const published = items.filter((item) => item.type === 'post' && item.status === 'publish' && item.slug);
  const postSlugs = new Set(published.map((post) => post.slug));

  const rewriteUrl = (url: string) => rewriteOldUrl(url, postSlugs);

  const posts = published
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((post, index): Story => {
      const thumbnail = attachments.get(post.meta._thumbnail_id ?? '');
      const iso = toIso(post.date);
      return {
        id: 10_000 + index,
        uuid: `wp-post-${post.id}`,
        name: decode(post.title),
        slug: post.slug,
        full_slug: `blog/${post.slug}`,
        first_published_at: iso,
        published_at: iso,
        content: {
          _uid: `wp-post-${post.id}`,
          component: 'post',
          title: decode(post.title),
          excerpt: excerptOf(post),
          published_on: post.date.slice(0, 16),
          cover_image: thumbnail
            ? { id: null, filename: canonical(thumbnail.attachmentUrl), alt: decode(thumbnail.meta._wp_attachment_image_alt ?? '') }
            : { id: null, filename: '' },
          body: htmlToRichText(post.content, { rewriteUrl }),
          seo_description: excerptOf(post),
        },
      };
    });

  const redirects = [
    ...published.map((post) => `/${post.slug}/ /blog/${post.slug}/ 301`),
    ...Object.entries(PAGE_REDIRECTS).map(([from, to]) => `${from} ${to} 301`),
    '/category/* /blog/ 301',
    '/tag/* /blog/ 301',
    '/feed/ /blog/ 301',
  ];

  return { posts, redirects };
}

/** Points links at the new site: old posts to /blog/, old pages to their new home. */
export function rewriteOldUrl(url: string, postSlugs: ReadonlySet<string>): string {
  if (!OLD_HOSTS.test(url)) return url;
  const path = new URL(url.replace(OLD_HOSTS, CANONICAL_ORIGIN)).pathname;
  if (path.startsWith('/wp-content/')) return canonical(url);

  const slug = path.replace(/^\/|\/$/g, '');
  if (postSlugs.has(slug)) return `/blog/${slug}/`;
  const normalised = `/${slug}/`.replace('//', '/');
  return PAGE_REDIRECTS[normalised] ?? normalised;
}

function canonical(url: string): string {
  return url.replace(OLD_HOSTS, CANONICAL_ORIGIN);
}

function excerptOf(post: WxrItem): string {
  const source = post.excerpt || post.content;
  const text = decode(source.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  if (text.length <= 160) return text;
  const cut = text.slice(0, 157);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

function toIso(wpDate: string): string {
  return `${wpDate.replace(' ', 'T')}.000Z`;
}
