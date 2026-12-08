import { MapiError, type MapiClient } from '../mapi';
import type { Story } from '../types';

/** Folders the site expects, with the content type new entries in them default to. */
export const FOLDERS = [
  { slug: 'blog', name: 'Blog', defaultRoot: 'post' },
  { slug: 'videos', name: 'Videos', defaultRoot: 'video' },
] as const;

/** What the Management API lists for each story (no content). */
export type RemoteStory = {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  full_slug: string;
  is_folder: boolean;
  is_startpage: boolean;
  parent_id: number | null;
};

type Planned = {
  key: string;
  folder: string | null;
  slug: string;
  name: string;
  isStartpage: boolean;
  path?: string;
  content: Story['content'];
};

export type ImportResult = {
  folders: { created: string[]; existing: string[] };
  created: string[];
  updated: string[];
  /** Stories Storyblok refused (for example a field over its length limit). The rest still import. */
  failed: { key: string; reason: string }[];
};

const trimSlashes = (slug: string) => slug.replace(/^\/+|\/+$/g, '');

/** "blog/" (a folder's start page) and "blog/post" keep their folder; "home" has none. */
export function storyKey(fullSlug: string, isStartpage = fullSlug.endsWith('/')): string {
  return isStartpage ? `${trimSlashes(fullSlug)}/` : trimSlashes(fullSlug);
}

/**
 * Orders the import: pages and settings first, then posts and videos oldest first, so the
 * newest video is published last and lists first on the site.
 */
export function planStories(stories: readonly Story[]): Planned[] {
  const byDate = (a: Story, b: Story) => (a.first_published_at ?? '').localeCompare(b.first_published_at ?? '');
  const isIn = (story: Story, folder: string) => story.full_slug.startsWith(`${folder}/`) && story.full_slug !== `${folder}/`;
  const inFolders = (story: Story) => FOLDERS.some((folder) => isIn(story, folder.slug));

  const ordered = [...stories.filter((story) => !inFolders(story)), ...FOLDERS.flatMap((folder) => stories.filter((story) => isIn(story, folder.slug)).sort(byDate))];

  return ordered.map((story) => {
    const isStartpage = story.full_slug.endsWith('/');
    const segments = trimSlashes(story.full_slug).split('/');
    const folder = isStartpage ? segments.join('/') : segments.length > 1 ? segments.slice(0, -1).join('/') : null;
    return {
      key: storyKey(story.full_slug),
      folder,
      slug: story.slug,
      name: story.name,
      isStartpage,
      ...(story.full_slug === 'home' && { path: '/' }),
      content: stripEditorFields(story.content),
    };
  });
}

/**
 * Story links in the content carry only the target's slug. Storyblok's editor also wants the
 * target's uuid, so it can follow the page if it's renamed. Fills it in where it's known.
 */
export function linkStoryIds<T>(content: T, uuidBySlug: ReadonlyMap<string, string>): T {
  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === 'object') {
      const record = node as Record<string, unknown>;
      const copy = Object.fromEntries(Object.entries(record).map(([key, inner]) => [key, walk(inner)]));
      if (record.linktype === 'story' && typeof record.cached_url === 'string' && !record.id) {
        const slug = trimSlashes(record.cached_url);
        const uuid = uuidBySlug.get(slug) ?? uuidBySlug.get(`${slug}/`);
        if (uuid) return { ...copy, id: uuid };
      }
      return copy;
    }
    return node;
  };
  return walk(content) as T;
}

type ImportOptions = {
  client: MapiClient;
  stories: readonly Story[];
  dryRun?: boolean;
  log?: (line: string) => void;
};

/**
 * Creates or updates every story and publishes it. Matches on the full slug, so running it
 * again updates the same stories instead of making copies.
 */
export async function importStories({ client, stories, dryRun = false, log = () => {} }: ImportOptions): Promise<ImportResult> {
  const result: ImportResult = { folders: { created: [], existing: [] }, created: [], updated: [], failed: [] };
  const remote = await client.listAll<RemoteStory>('/stories', 'stories');

  const folderIds = new Map(remote.filter((story) => story.is_folder).map((story) => [trimSlashes(story.full_slug), story.id]));
  const existing = new Map(remote.filter((story) => !story.is_folder).map((story) => [storyKey(story.full_slug, story.is_startpage), story]));

  for (const folder of FOLDERS) {
    if (folderIds.has(folder.slug)) {
      result.folders.existing.push(folder.slug);
      continue;
    }
    result.folders.created.push(folder.slug);
    if (dryRun) continue;
    const { story } = await client.post<{ story: RemoteStory }>('/stories', {
      story: { name: folder.name, slug: folder.slug, is_folder: true, parent_id: 0, default_root: folder.defaultRoot },
    });
    folderIds.set(folder.slug, story.id);
    log(`  Folder ${folder.slug}`);
  }

  const plan = planStories(stories);
  const uuidBySlug = new Map<string, string>([...existing].map(([key, story]) => [key, story.uuid]));
  const written: { story: Record<string, unknown> & { content: Story['content'] }; id: number }[] = [];

  for (const planned of plan) {
    const found = existing.get(planned.key);
    if (dryRun) {
      (found ? result.updated : result.created).push(planned.key);
      continue;
    }

    const story = {
      name: planned.name,
      slug: planned.slug,
      parent_id: planned.folder ? (folderIds.get(planned.folder) ?? 0) : 0,
      is_startpage: planned.isStartpage,
      ...(planned.path && { path: planned.path }),
      content: planned.content,
    };
    let response: { story: RemoteStory };
    try {
      response = found
        ? await client.put<{ story: RemoteStory }>(`/stories/${found.id}`, { story, publish: 1, force_update: 1 })
        : await client.post<{ story: RemoteStory }>('/stories', { story, publish: 1 });
    } catch (error) {
      if (!(error instanceof MapiError && error.status === 422)) throw error;
      result.failed.push({ key: planned.key, reason: error.message });
      log(`  Skipped ${planned.key}: Storyblok refused it`);
      continue;
    }
    (found ? result.updated : result.created).push(planned.key);
    uuidBySlug.set(planned.key, response.story.uuid);
    written.push({ story, id: response.story.id });
    log(`  ${found ? 'Updated' : 'Created'} ${planned.key}`);
  }

  // Second pass: now every page has a uuid, give story links their target's id.
  // The whole story is sent again, so nothing depends on how the API merges a partial update.
  for (const { story, id } of written) {
    const linked = linkStoryIds(story.content, uuidBySlug);
    if (JSON.stringify(linked) === JSON.stringify(story.content)) continue;
    await client.put(`/stories/${id}`, { story: { ...story, content: linked }, publish: 1, force_update: 1 });
  }

  return result;
}

/** Draft-only editor markers must never be written back as content. */
function stripEditorFields<T>(content: T): T {
  return JSON.parse(JSON.stringify(content, (key, value: unknown) => (key === '_editable' ? undefined : value))) as T;
}
