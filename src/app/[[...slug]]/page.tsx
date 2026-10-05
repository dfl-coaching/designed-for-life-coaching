import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LivePreview } from '@/components/preview/LivePreview';
import { StoryView } from '@/components/StoryView';
import { getRenderContext, getStory, isPreviewBuild, listRoutableStories } from '@/lib/storyblok';
import { isRoutable, segmentsToSlug, slugToSegments, storyPath } from '@/lib/storyblok/routes';

type PageProps = { params: Promise<{ slug?: string[] }> };

// Static export: every page is generated at build time, and nothing else exists.
export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string[] }[]> {
  const stories = await listRoutableStories();
  return stories.map((story) => ({ slug: slugToSegments(story.full_slug) }));
}

async function loadStory(params: PageProps['params']) {
  const { slug } = await params;
  const story = await getStory(segmentsToSlug(slug));
  return story && isRoutable(story) ? story : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const story = await loadStory(params);
  if (!story) return {};

  const { content } = story;
  const isHome = slugToSegments(story.full_slug).length === 0;
  const title = content.component === 'page' ? content.seo_title || story.name : content.component === 'post' ? content.title : story.name;
  const description = 'seo_description' in content && content.seo_description ? content.seo_description : undefined;

  return {
    title: isHome ? { absolute: title } : title,
    description,
    alternates: { canonical: storyPath(story.full_slug) },
    openGraph: { title, description, type: content.component === 'post' ? 'article' : 'website' },
  };
}

export default async function Page({ params }: PageProps) {
  const story = await loadStory(params);
  if (!story) notFound();

  const ctx = await getRenderContext();
  return isPreviewBuild ? <LivePreview story={story} ctx={ctx} /> : <StoryView story={story} ctx={ctx} />;
}
