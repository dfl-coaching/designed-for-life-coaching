import { REGIONS, isRegion } from './storyblok/mapi';

/**
 * Build-time configuration, read once and validated.
 * Fail fast with a clear message rather than shipping a half-configured site.
 */

export type ContentVersion = 'published' | 'draft';

export type AppConfig = {
  source: 'storyblok' | 'fixtures';
  version: ContentVersion;
  accessToken?: string;
  apiBase: string;
  siteUrl: string;
  contactFormKey?: string;
  /** Only set on the preview deployment. It switches the build to draft content. */
  previewToken?: string;
};

type Env = Record<string, string | undefined>;

export function readConfig(env: Env = process.env): AppConfig {
  const useFixtures = env.CONTENT_SOURCE === 'fixtures';
  const previewToken = env.STORYBLOK_PREVIEW_TOKEN || undefined;
  const version: ContentVersion = previewToken ? 'draft' : 'published';
  const accessToken = previewToken ?? env.STORYBLOK_PUBLIC_TOKEN;

  if (!useFixtures && !accessToken) {
    throw new Error(
      'Missing Storyblok token. Set STORYBLOK_PUBLIC_TOKEN (production) or ' +
        'STORYBLOK_PREVIEW_TOKEN (preview), or CONTENT_SOURCE=fixtures for local work.',
    );
  }

  return {
    source: useFixtures ? 'fixtures' : 'storyblok',
    version,
    accessToken,
    apiBase: env.STORYBLOK_API_BASE ?? cdnBase(env.STORYBLOK_REGION),
    siteUrl: (env.NEXT_PUBLIC_SITE_URL ?? 'https://www.designedforlifecoaching.com').replace(/\/$/, ''),
    contactFormKey: env.NEXT_PUBLIC_WEB3FORMS_KEY || undefined,
    previewToken,
  };
}

/** Content API address for the space's server location. EU unless STORYBLOK_REGION says otherwise. */
function cdnBase(region: string | undefined): string {
  const name = (region ?? 'eu').toLowerCase();
  if (!isRegion(name)) throw new Error(`STORYBLOK_REGION must be one of eu, us, ca, ap (got "${region}").`);
  return REGIONS[name].cdn;
}

/** Logo card (1200 x 630) used when a page is shared, unless a post has its own cover photo. */
export const SHARE_IMAGE = '/share-image.png';
