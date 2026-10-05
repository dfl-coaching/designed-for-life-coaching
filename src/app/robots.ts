import type { MetadataRoute } from 'next';
import { isPreviewBuild, siteUrl } from '@/lib/storyblok';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return isPreviewBuild
    ? { rules: { userAgent: '*', disallow: '/' } }
    : { rules: { userAgent: '*', allow: '/' }, sitemap: `${siteUrl}/sitemap.xml` };
}
