import { cache } from 'react';
import fixturePages from '../../../fixtures/pages.json';
import fixturePosts from '../../../fixtures/posts.json';
import fixtureVideos from '../../../fixtures/videos.json';
import { readConfig } from '../config';
import { InMemorySource, StoryblokCdnSource, type ContentSource } from './content-source';
import { SITE_CONFIG_SLUG, isRoutable, toPostSummaries } from './routes';
import type { RenderContext, SiteConfigStory, Story } from './types';
import { toVideoSummaries } from './videos';

const config = readConfig();

const source: ContentSource =
  config.source === 'fixtures'
    ? new InMemorySource([...fixturePages, ...fixturePosts, ...fixtureVideos] as unknown as Story[])
    : new StoryblokCdnSource({ apiBase: config.apiBase, accessToken: config.accessToken!, version: config.version });

// `cache` dedupes calls within one render, so every page asks Storyblok once per build step.
export const listStories = cache(() => source.listStories());

export const getStory = cache((fullSlug: string) => source.getStory(fullSlug));

export async function listRoutableStories(): Promise<Story[]> {
  return (await listStories()).filter(isRoutable);
}

export const getSiteConfig = cache(async (): Promise<SiteConfigStory | null> => {
  const story = await getStory(SITE_CONFIG_SLUG);
  return story?.content.component === 'site_config' ? (story as SiteConfigStory) : null;
});

export async function getRenderContext(): Promise<RenderContext> {
  const stories = await listStories();
  return {
    posts: toPostSummaries(stories),
    videos: toVideoSummaries(stories),
    contactFormKey: config.contactFormKey,
    siteUrl: config.siteUrl,
  };
}

export const siteUrl = config.siteUrl;
export const isPreviewBuild = config.version === 'draft';
