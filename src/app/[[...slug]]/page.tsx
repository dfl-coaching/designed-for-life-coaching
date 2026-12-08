import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LivePreview } from '@/components/preview/LivePreview';
import { StoryView } from '@/components/StoryView';
import { SHARE_IMAGE } from '@/lib/config';
import { articleGraph, toJsonLd } from '@/lib/structured-data';
import { getRenderContext, getStory, isPreviewBuild, listRoutableStories, siteUrl } from '@/lib/storyblok';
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
    openGraph: {
      title,
      description,
      type: content.component === 'post' ? 'article' : 'website',
      // Shown when a link is shared (WhatsApp, Facebook, LinkedIn): a post's cover photo, otherwise the logo card.
      images: [content.component === 'post' && content.cover_image?.filename ? content.cover_image.filename : SHARE_IMAGE],
    },
  };
}

export default async function Page({ params }: PageProps) {
  const story = await loadStory(params);
  if (!story) notFound();

  const ctx = await getRenderContext();
  if (isPreviewBuild) return <LivePreview story={story} ctx={ctx} />;

  const { content } = story;
  const article =
    content.component === 'post'
      ? articleGraph(siteUrl, {
          url: `${siteUrl}${storyPath(story.full_slug)}`,
          headline: content.title,
          description: content.seo_description || content.excerpt || undefined,
          image: content.cover_image?.filename || undefined,
          datePublished: content.published_on,
          dateModified: story.published_at ?? undefined,
        })
      : null;

  return (
    <>
      {article && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(article) }} />}
      <StoryView story={story} ctx={ctx} />
    </>
  );
}
