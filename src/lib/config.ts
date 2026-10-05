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
    apiBase: env.STORYBLOK_API_BASE ?? 'https://api.storyblok.com/v2/cdn',
    siteUrl: (env.NEXT_PUBLIC_SITE_URL ?? 'https://www.designedforlifecoaching.com').replace(/\/$/, ''),
    contactFormKey: env.NEXT_PUBLIC_WEB3FORMS_KEY || undefined,
    previewToken,
  };
}
