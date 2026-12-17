import { imageSize } from 'image-size';
import type { FetchLike, MapiClient, Region } from '../mapi';

/**
 * Images to copy into Storyblok: everything the old WordPress site serves from its uploads
 * folder, and new images kept in the project under public/fixtures-media/ (referenced in the
 * fixtures as "/fixtures-media/…", which also lets local fixture builds show them).
 */
const MIGRATABLE_IMAGE =
  /https?:\/\/(?:www\.)?designedforlifecoaching\.com\/wp-content\/uploads\/[^\s"'<>)\\]+|(?<![\w.:/-])\/fixtures-media\/[^\s"'<>)\\]+/g;

const LOCAL_PREFIX = '/fixtures-media/';

/** True for an image kept in the project rather than on WordPress. */
export function isLocalImage(reference: string): boolean {
  return reference.startsWith(LOCAL_PREFIX);
}

const ASSET_HOSTS: Record<Region, string> = {
  eu: 'a.storyblok.com',
  us: 'a-us.storyblok.com',
  ca: 'a-ca.storyblok.com',
  ap: 'a-ap.storyblok.com',
};

export type MigratedAsset = { id: number; filename: string };

/** Old WordPress URL → the same image in Storyblok's asset library. */
export type AssetMap = ReadonlyMap<string, MigratedAsset>;

export type RemoteAsset = { id: number; filename: string };

type SignedUpload = {
  id: number;
  post_url: string;
  fields: Record<string, string>;
  pretty_url?: string;
};

/** Finds every WordPress image referenced anywhere in the content, without duplicates. */
export function collectImageUrls(content: unknown): string[] {
  return [...new Set(JSON.stringify(content).match(MIGRATABLE_IMAGE) ?? [])].sort();
}

/**
 * The name the image gets in Storyblok. WordPress keeps uploads in year/month folders, so two
 * files can share a name; the folder date in front keeps them apart and makes re-runs find them.
 * "…/uploads/2024/02/Squat.png" → "2024-02-squat.png"
 */
export function assetName(wordpressUrl: string): string {
  if (isLocalImage(wordpressUrl)) {
    const file = wordpressUrl.slice(LOCAL_PREFIX.length).split('/').join('-');
    return `site-${file}`.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/-+/g, '-');
  }
  const path = new URL(wordpressUrl).pathname.replace(/^\/wp-content\/uploads\//, '');
  const parts = decodeURIComponent(path).split('/');
  const file = parts.pop()!;
  const dated = parts.filter((part) => /^\d+$/.test(part)).join('-');
  return `${dated ? `${dated}-` : ''}${file}`
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-');
}

/** The file name at the end of a Storyblok asset URL, for matching uploads from an earlier run. */
export function remoteAssetName(filename: string): string {
  return decodeURIComponent(filename.split('/').pop() ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Replaces every WordPress image URL in the content with its Storyblok copy. Asset fields
 * ({ filename, alt, … }) also get the new asset id, so the editor links them to the library.
 * Returns a new value; the input is not changed.
 */
export function rewriteAssetUrls<T>(value: T, assets: AssetMap): T {
  const swapString = (text: string): string => text.replace(MIGRATABLE_IMAGE, (url) => assets.get(url)?.filename ?? url);

  const walk = (node: unknown): unknown => {
    if (typeof node === 'string') return swapString(node);
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === 'object') {
      const record = node as Record<string, unknown>;
      const copy = Object.fromEntries(Object.entries(record).map(([key, inner]) => [key, walk(inner)]));
      const migrated = typeof record.filename === 'string' ? assets.get(record.filename) : undefined;
      return migrated ? { ...copy, id: migrated.id, filename: migrated.filename } : copy;
    }
    return node;
  };

  return walk(value) as T;
}

export type AssetMigrationResult = {
  assets: Map<string, MigratedAsset>;
  uploaded: string[];
  reused: string[];
  failed: { url: string; reason: string }[];
};

type MigrateOptions = {
  client: MapiClient;
  region: Region;
  urls: readonly string[];
  /** Downloads from WordPress and uploads to Storyblok's storage (not the Management API). */
  fetchFn?: FetchLike;
  /** Reads an image kept in the project, given its "/fixtures-media/…" reference. */
  readLocal?: (reference: string) => Promise<Uint8Array>;
  dryRun?: boolean;
  log?: (line: string) => void;
};

/**
 * Copies each image into Storyblok, skipping any already uploaded by an earlier run.
 * A failed image is reported and left pointing at WordPress; the rest carry on.
 */
export async function migrateAssets({ client, region, urls, fetchFn = fetch, readLocal, dryRun = false, log = () => {} }: MigrateOptions): Promise<AssetMigrationResult> {
  const result: AssetMigrationResult = { assets: new Map(), uploaded: [], reused: [], failed: [] };

  const existing = new Map<string, RemoteAsset>();
  for (const asset of await client.listAll<RemoteAsset>('/assets', 'assets')) {
    existing.set(remoteAssetName(asset.filename), asset);
  }

  // Guard against copying everything twice: if the space already holds images but none match
  // by name, something about the names changed, and re-uploading would fill it with duplicates.
  const matches = urls.filter((url) => existing.has(assetName(url))).length;
  if (!dryRun && existing.size > 0 && matches === 0 && urls.length > 0) {
    const sample = [...existing.keys()].slice(0, 3).join(', ');
    throw new Error(
      `The space already has ${existing.size} images, but none match the WordPress image names (for example ${sample}). ` +
        'Stopped so nothing is uploaded twice. Send this message to whoever looks after the code.',
    );
  }

  for (const [index, url] of urls.entries()) {
    const name = assetName(url);
    const found = existing.get(name);
    if (found) {
      result.assets.set(url, { id: found.id, filename: found.filename });
      result.reused.push(url);
      continue;
    }
    if (dryRun) {
      result.uploaded.push(url);
      continue;
    }

    try {
      result.assets.set(url, await uploadOne({ client, region, url, name, fetchFn, readLocal }));
      result.uploaded.push(url);
      log(`  Image ${index + 1}/${urls.length}: ${name}`);
    } catch (error) {
      result.failed.push({ url, reason: error instanceof Error ? error.message : String(error) });
      log(`  Image ${index + 1}/${urls.length}: ${name} FAILED, left on WordPress`);
    }
  }

  return result;
}

type UploadOne = { client: MapiClient; region: Region; url: string; name: string; fetchFn: FetchLike; readLocal?: (reference: string) => Promise<Uint8Array> };

async function readImage({ url, fetchFn, readLocal }: Pick<UploadOne, 'url' | 'fetchFn' | 'readLocal'>): Promise<{ bytes: Uint8Array; type: string }> {
  if (isLocalImage(url)) {
    if (!readLocal) throw new Error('no way to read images kept in the project');
    const bytes = await readLocal(url);
    const format = imageSize(bytes).type;
    return { bytes, type: `image/${format === 'jpg' ? 'jpeg' : format}` };
  }
  const download = await fetchFn(url);
  if (!download.ok) throw new Error(`download failed with ${download.status}`);
  return { bytes: new Uint8Array(await download.arrayBuffer()), type: download.headers.get('content-type') ?? 'application/octet-stream' };
}

async function uploadOne({ client, region, url, name, fetchFn, readLocal }: UploadOne): Promise<MigratedAsset> {
  const { bytes, type } = await readImage({ url, fetchFn, readLocal });
  const { width, height } = imageSize(bytes);

  // 1. Ask Storyblok where to put the file. The size goes into the asset's URL, which the
  //    site reads to reserve space for the image before it loads.
  const signed = await client.post<SignedUpload>('/assets', { filename: name, size: `${width}x${height}`, validate_upload: 1 });

  // 2. Send the file straight to storage with the signed fields.
  const form = new FormData();
  for (const [key, value] of Object.entries(signed.fields)) form.append(key, value);
  form.append('file', new Blob([Uint8Array.from(bytes)], { type }), name);
  const upload = await fetchFn(signed.post_url, { method: 'POST', body: form });
  if (!upload.ok) throw new Error(`upload to storage failed with ${upload.status}`);

  // 3. Confirm, so Storyblok checks the file arrived.
  await client.get(`/assets/${signed.id}/finish_upload`);

  return { id: signed.id, filename: publicUrl(signed, region) };
}

function publicUrl(signed: SignedUpload, region: Region): string {
  if (signed.pretty_url) return signed.pretty_url.startsWith('//') ? `https:${signed.pretty_url}` : signed.pretty_url;
  return `https://${ASSET_HOSTS[region]}/${signed.fields.key}`;
}
