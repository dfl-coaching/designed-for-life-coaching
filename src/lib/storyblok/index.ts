import { cache } from 'react';
import fixtures from '../../../fixtures/stories.json';
import { readConfig } from '../config';
import { InMemorySource, StoryblokCdnSource, type ContentSource } from './content-source';
import { SITE_CONFIG_SLUG, isRoutable, toPostSummaries } from './routes';
import type { RenderContext, SiteConfigStory, Story } from './types';

const config = readConfig();

const source: ContentSource =
  config.source === 'fixtures'
    ? new InMemorySource(fixtures as unknown as Story[])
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
  return {
    posts: toPostSummaries(await listStories()),
    contactFormKey: config.contactFormKey,
    siteUrl: config.siteUrl,
  };
}

export const siteUrl = config.siteUrl;
export const isPreviewBuild = config.version === 'draft';
