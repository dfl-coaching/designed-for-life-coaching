import type { MetadataRoute } from 'next';
import { isPreviewBuild, listRoutableStories, siteUrl } from '@/lib/storyblok';
import { storyPath } from '@/lib/storyblok/routes';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isPreviewBuild) return [];
  const stories = await listRoutableStories();
  return stories.map((story) => ({
    url: `${siteUrl}${storyPath(story.full_slug)}`,
    lastModified: story.published_at ?? undefined,
  }));
}
