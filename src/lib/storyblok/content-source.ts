import type { ContentVersion } from '../config';
import type { Story } from './types';

/**
 * Where stories come from. The site only talks to this interface, so the
 * Storyblok API, local fixtures and test doubles are interchangeable.
 */
export interface ContentSource {
  /** Returns null when the story does not exist. */
  getStory(fullSlug: string): Promise<Story | null>;
  listStories(): Promise<Story[]>;
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

type CdnOptions = {
  apiBase: string;
  accessToken: string;
  version: ContentVersion;
  fetchFn?: FetchLike;
  perPage?: number;
};

export class StoryblokCdnSource implements ContentSource {
  private readonly fetchFn: FetchLike;
  private readonly perPage: number;
  private cacheVersion?: Promise<string | undefined>;

  constructor(private readonly options: CdnOptions) {
    this.fetchFn = options.fetchFn ?? fetch;
    this.perPage = options.perPage ?? 100;
  }

  async getStory(fullSlug: string): Promise<Story | null> {
    const response = await this.request(`/stories/${encodeSlug(fullSlug)}`);
    if (response.status === 404) return null;
    const body = (await response.json()) as { story: Story };
    return body.story;
  }

  async listStories(): Promise<Story[]> {
    const stories: Story[] = [];
    for (let page = 1; ; page++) {
      const response = await this.request('/stories', { page: String(page), per_page: String(this.perPage) });
      const body = (await response.json()) as { stories: Story[] };
      stories.push(...body.stories);

      const total = Number(response.headers.get('total') ?? stories.length);
      if (stories.length >= total || body.stories.length === 0) return stories;
    }
  }

  /**
   * Storyblok's content API is cached. A build that starts the moment the coach presses Publish
   * asks for the space's current content version ("cv") first, so every request in the build
   * gets what was just published rather than a cached copy.
   */
  private currentVersion(): Promise<string | undefined> {
    this.cacheVersion ??= this.send('/spaces/me', {})
      .then(async (response) => {
        const body = (await response.json()) as { space?: { version?: number } };
        return body.space?.version ? String(body.space.version) : undefined;
      })
      .catch(() => undefined);
    return this.cacheVersion;
  }

  private async request(path: string, params: Record<string, string> = {}): Promise<Response> {
    const cv = await this.currentVersion();
    return this.send(path, { ...params, ...(cv && { cv }) });
  }

  private async send(path: string, params: Record<string, string>): Promise<Response> {
    const query = new URLSearchParams({
      token: this.options.accessToken,
      version: this.options.version,
      ...params,
    });
    const url = `${this.options.apiBase}${path}?${query}`;
    // No cache option: Next.js then fetches once while building the static pages. Forcing
    // "no-store" makes a static export fail ("couldn't be rendered statically").
    const response = await this.fetchFn(url);

    if (!response.ok && response.status !== 404) {
      // Never echo the URL: it contains the access token.
      throw new Error(`Storyblok request to ${path} failed with ${response.status} ${response.statusText}`);
    }
    return response;
  }
}

/** Serves stories from a JSON array. Used for local development, CI builds and tests. */
export class InMemorySource implements ContentSource {
  constructor(private readonly stories: readonly Story[]) {}

  async getStory(fullSlug: string): Promise<Story | null> {
    const wanted = trimSlashes(fullSlug);
    return this.stories.find((story) => trimSlashes(story.full_slug) === wanted) ?? null;
  }

  async listStories(): Promise<Story[]> {
    return [...this.stories];
  }
}

function encodeSlug(slug: string): string {
  return trimSlashes(slug).split('/').map(encodeURIComponent).join('/');
}

function trimSlashes(slug: string): string {
  return slug.replace(/^\/+|\/+$/g, '');
}
