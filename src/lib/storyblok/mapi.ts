/**
 * Minimal client for Storyblok's Management API, used by the setup and schema scripts.
 *
 * - Picks the base URL from the space's region (EU unless told otherwise).
 * - Spaces requests out to stay under the free plan's limit (3 per second).
 * - Retries rate-limit and server errors with backoff, so a long import survives a busy API.
 *
 * Never logs the token: errors name the method, path and status only.
 */

export const REGIONS = {
  eu: { mapi: 'https://mapi.storyblok.com/v1', cdn: 'https://api.storyblok.com/v2/cdn' },
  us: { mapi: 'https://api-us.storyblok.com/v1', cdn: 'https://api-us.storyblok.com/v2/cdn' },
  ca: { mapi: 'https://api-ca.storyblok.com/v1', cdn: 'https://api-ca.storyblok.com/v2/cdn' },
  ap: { mapi: 'https://api-ap.storyblok.com/v1', cdn: 'https://api-ap.storyblok.com/v2/cdn' },
} as const;

export type Region = keyof typeof REGIONS;

export function isRegion(value: string | undefined): value is Region {
  return value !== undefined && value in REGIONS;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type MapiOptions = {
  spaceId: string;
  token: string;
  region?: Region;
  /** Overrides the region's base URL; used by tests. */
  baseUrl?: string;
  fetchFn?: FetchLike;
  /** Minimum gap between requests. 350 ms keeps under 3 per second. */
  minIntervalMs?: number;
  maxRetries?: number;
  sleep?: (ms: number) => Promise<void>;
};

export class MapiError extends Error {
  constructor(
    readonly method: string,
    readonly path: string,
    readonly status: number,
    detail: string,
  ) {
    super(`${method} ${path} failed with ${status}${detail ? `: ${detail.slice(0, 300)}` : ''}`);
    this.name = 'MapiError';
  }
}

export class MapiClient {
  private readonly base: string;
  private readonly fetchFn: FetchLike;
  private readonly minInterval: number;
  private readonly maxRetries: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private lastRequestAt = 0;

  constructor(private readonly options: MapiOptions) {
    this.base = `${options.baseUrl ?? REGIONS[options.region ?? 'eu'].mapi}/spaces/${options.spaceId}`;
    this.fetchFn = options.fetchFn ?? fetch;
    this.minInterval = options.minIntervalMs ?? 350;
    this.maxRetries = options.maxRetries ?? 5;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  }

  get<T>(path: string, query: Record<string, string | number> = {}): Promise<T> {
    return this.request<T>('GET', withQuery(path, query));
  }

  post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  put<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('PUT', path, body);
  }

  delete(path: string): Promise<unknown> {
    return this.request('DELETE', path);
  }

  /** Reads every page of a paged endpoint, e.g. listAll('/stories', 'stories'). */
  async listAll<T>(path: string, key: string, query: Record<string, string | number> = {}): Promise<T[]> {
    const items: T[] = [];
    for (let page = 1; ; page++) {
      const body = await this.get<Record<string, T[]>>(path, { ...query, page, per_page: 100 });
      const batch = body[key] ?? [];
      items.push(...batch);
      if (batch.length < 100) return items;
    }
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      await this.throttle();
      const response = await this.fetchFn(`${this.base}${path}`, {
        method,
        headers: { Authorization: this.options.token, 'Content-Type': 'application/json' },
        ...(body !== undefined && { body: JSON.stringify(body) }),
      });

      if (response.ok) {
        const text = await response.text();
        return (text ? JSON.parse(text) : {}) as T;
      }

      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt >= this.maxRetries) {
        throw new MapiError(method, path.split('?')[0]!, response.status, await safeText(response));
      }
      const retryAfter = Number(response.headers.get('retry-after'));
      await this.sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 1000 * 2 ** attempt);
    }
  }

  private async throttle(): Promise<void> {
    const wait = this.lastRequestAt + this.minInterval - Date.now();
    if (wait > 0) await this.sleep(wait);
    this.lastRequestAt = Date.now();
  }
}

function withQuery(path: string, query: Record<string, string | number>): string {
  const params = new URLSearchParams(Object.entries(query).map(([key, value]) => [key, String(value)]));
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

async function safeText(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return '';
  }
}
