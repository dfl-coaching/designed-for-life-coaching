/**
 * Sets up the whole Storyblok space in one go, and is safe to run again.
 *
 *   npm run storyblok:check   # show what would happen, change nothing
 *   npm run storyblok:setup   # do it
 *
 * 1. Checks it can reach the space.
 * 2. Pushes the block library (same as npm run schema:push).
 * 3. Makes sure there's a public token (live site) and a preview token (drafts).
 * 4. Creates the blog and videos folders.
 * 5. Copies every image from the WordPress site into Storyblok's asset library.
 * 6. Creates or updates every page, post and video from fixtures/, pointing at the new images,
 *    and publishes them.
 * 7. Removes Storyblok's demo blocks.
 * 8. Optional: sets the visual editor's preview URL and the webhooks that rebuild the site.
 *
 * Reads .env.local. Needs STORYBLOK_SPACE_ID and STORYBLOK_MANAGEMENT_TOKEN; see .env.example.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { MapiClient, MapiError, isRegion, type Region } from '../src/lib/storyblok/mapi';
import { collectImageUrls, migrateAssets, rewriteAssetUrls } from '../src/lib/storyblok/migrate/assets';
import { ensureAccessTokens, ensureWebhooks, removeDemoComponents, setPreviewUrl, syncSchema } from '../src/lib/storyblok/migrate/space';
import { importStories } from '../src/lib/storyblok/migrate/stories';
import { setEnvValue } from '../src/lib/storyblok/migrate/env-file';
import type { Story } from '../src/lib/storyblok/types';

const ROOT = resolve(import.meta.dirname, '..');
const ENV_FILE = resolve(ROOT, '.env.local');
const FIXTURES = ['fixtures/pages.json', 'fixtures/posts.json', 'fixtures/videos.json'];

const log = (line = '') => console.log(line);
const step = (title: string) => log(`\n== ${title}`);

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const spaceId = requireEnv('STORYBLOK_SPACE_ID');
  const token = requireEnv('STORYBLOK_MANAGEMENT_TOKEN');
  const regionName = (process.env.STORYBLOK_REGION ?? 'eu').toLowerCase();
  if (!isRegion(regionName)) throw new Error(`STORYBLOK_REGION must be one of eu, us, ca, ap (got "${regionName}").`);
  const region: Region = regionName;

  const client = new MapiClient({ spaceId, token, region });
  if (dryRun) log('Dry run: reading only, nothing will be changed.');

  step('1. Connecting to Storyblok');
  const { space } = await client.get<{ space: { name: string } }>('').catch((error: unknown) => {
    if (error instanceof MapiError && (error.status === 401 || error.status === 404)) {
      throw new Error(
        `Storyblok refused access to space ${spaceId} (${error.status}). Check STORYBLOK_SPACE_ID, that the personal access ` +
          `token has access to this space, and that STORYBLOK_REGION matches the space's server location (${region}).`,
      );
    }
    throw error;
  });
  log(`  Connected to "${space.name}" (${region.toUpperCase()} server).`);

  step('2. Block library');
  const schema = await syncSchema(client, { dryRun, log });
  log(`  ${schema.create.length} to create, ${schema.update.length} to update, ${schema.unchanged.length} already up to date.`);

  step('3. Access tokens');
  const tokens = await unlessBlocked(() => ensureAccessTokens(client, { dryRun }), 'reading access tokens');
  if (tokens) log(tokens.created.length ? `  Created: ${tokens.created.join(', ')}` : '  Public and preview tokens already exist.');
  else log('  Make them in Storyblok instead: Settings > Access Tokens > New Access Token, one Public and one Preview.');

  step('4 to 6. Images and content');
  const stories = FIXTURES.flatMap((file) => JSON.parse(readFileSync(resolve(ROOT, file), 'utf8')) as Story[]);
  const urls = collectImageUrls(stories.map((story) => story.content));
  log(`  ${urls.length} images to copy into Storyblok (already copied ones are skipped).`);
  const readLocal = async (reference: string) => new Uint8Array(await readFile(resolve(ROOT, 'public', reference.replace(/^\//, ''))));
  const images = await migrateAssets({ client, region, urls, readLocal, dryRun, log });
  const migrated = stories.map((story) => ({ ...story, content: rewriteAssetUrls(story.content, images.assets) }));
  const content = await importStories({ client, stories: migrated, dryRun, log });
  log(`  Folders: ${[...content.folders.created, ...content.folders.existing].join(', ')}`);
  log(`  Stories: ${content.created.length} created, ${content.updated.length} updated and published.`);

  step('7. Demo blocks');
  const removed = await removeDemoComponents(client, { dryRun });
  log(removed.length ? `  Removed: ${removed.join(', ')}` : '  None left.');

  step('8. Preview and automatic rebuilds');
  const previewUrl = process.env.STORYBLOK_PREVIEW_URL;
  if (previewUrl) {
    const done = await unlessBlocked(() => setPreviewUrl(client, previewUrl, { dryRun }).then(() => true), 'setting the preview URL');
    log(done ? `  Visual editor preview: ${previewUrl}` : `  Set it in Storyblok instead: Settings > Visual Editor > Location: ${previewUrl}`);
  } else {
    log('  Skipped preview URL: set STORYBLOK_PREVIEW_URL once the preview site exists, then run again.');
  }
  const hooks = [
    { name: 'Rebuild live site', endpoint: process.env.CLOUDFLARE_DEPLOY_HOOK_LIVE },
    { name: 'Rebuild preview', endpoint: process.env.CLOUDFLARE_DEPLOY_HOOK_PREVIEW },
  ].filter((hook): hook is { name: string; endpoint: string } => Boolean(hook.endpoint));
  if (hooks.length) {
    const webhooks = await unlessBlocked(() => ensureWebhooks(client, hooks, { dryRun }), 'creating webhooks');
    if (webhooks) log(`  Webhooks: ${webhooks.created.length} created, ${webhooks.updated.length} updated, ${webhooks.unchanged.length} already set.`);
    else log('  Add them in Storyblok instead: Settings > Webhooks, one per deploy hook, on story published, unpublished, deleted and moved.');
  } else {
    log('  Skipped webhooks: set CLOUDFLARE_DEPLOY_HOOK_LIVE and CLOUDFLARE_DEPLOY_HOOK_PREVIEW, then run again.');
  }

  if (!dryRun && tokens?.publicToken && existsSync(ENV_FILE)) {
    setEnvValue(ENV_FILE, 'STORYBLOK_PUBLIC_TOKEN', tokens.publicToken, { onlyIfEmpty: true, read: readFileSync, write: writeFileSync });
  }

  step('Done');
  if (content.failed.length) {
    log(`  ${content.failed.length} story(ies) were refused by Storyblok and not imported:`);
    for (const { key, reason } of content.failed) log(`    ${key}: ${reason}`);
    log('  Send this list to whoever looks after the code; the rest of the site imported fine.');
  }
  if (images.failed.length) {
    log(`  ${images.failed.length} image(s) could not be copied into Storyblok:`);
    for (const { url, reason } of images.failed) log(`    ${url} (${reason})`);
    log('  Run the command again to retry them.');
  }
  if (!dryRun && tokens) {
    log('\n  For Cloudflare (keep these private):');
    log(`    Live project:    STORYBLOK_PUBLIC_TOKEN=${tokens.publicToken ?? '(missing)'}`);
    log(`    Preview project: STORYBLOK_PREVIEW_TOKEN=${tokens.previewToken ?? '(missing)'}`);
  } else if (!dryRun) {
    log('\n  For Cloudflare: copy the Public and Preview tokens from Storyblok > Settings > Access Tokens.');
  }
}

/**
 * Storyblok's newer, restricted personal tokens can't use some space settings endpoints
 * (403 "does not support this token type"). Those steps are conveniences, so the setup
 * says what to do by hand and carries on instead of stopping.
 */
async function unlessBlocked<T>(run: () => Promise<T>, what: string): Promise<T | undefined> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof MapiError && (error.status === 401 || error.status === 403)) {
      log(`  Skipped ${what}: Storyblok doesn't allow this with a personal access token.`);
      return undefined;
    }
    throw error;
  }
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Add it to .env.local (see .env.example).`);
  return value;
}

main().catch((error: unknown) => {
  console.error(`\nSetup stopped: ${error instanceof Error ? error.message : String(error)}`);
  console.error('Nothing is lost: fix the problem and run the same command again. It carries on where it left off.');
  process.exitCode = 1;
});
