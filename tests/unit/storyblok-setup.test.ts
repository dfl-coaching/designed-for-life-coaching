import { describe, expect, it } from 'vitest';
import { readConfig } from '@/lib/config';
import { MapiClient, MapiError } from '@/lib/storyblok/mapi';
import { assetName, collectImageUrls, migrateAssets, rewriteAssetUrls } from '@/lib/storyblok/migrate/assets';
import { updateEnvText } from '@/lib/storyblok/migrate/env-file';
import { ensureAccessTokens, ensureWebhooks, removeDemoComponents, setPreviewUrl, syncSchema } from '@/lib/storyblok/migrate/space';
import { importStories, linkStoryIds, planStories } from '@/lib/storyblok/migrate/stories';
import type { Story } from '@/lib/storyblok/types';
import fixturePages from '../../fixtures/pages.json';
import fixturePosts from '../../fixtures/posts.json';
import fixtureVideos from '../../fixtures/videos.json';
import { FakeStoryblok, TINY_PNG } from './fake-storyblok';

const WP = 'https://www.designedforlifecoaching.com/wp-content/uploads';
const allFixtures = [...fixturePages, ...fixturePosts, ...fixtureVideos] as unknown as Story[];

function setup() {
  const fake = new FakeStoryblok();
  const client = new MapiClient({ spaceId: '123', token: 'personal-token', fetchFn: fake.fetch, minIntervalMs: 0, sleep: async () => {} });
  return { fake, client };
}

describe('Management API client', () => {
  it('sends the token and retries when Storyblok says to slow down', async () => {
    const { fake, client } = setup();
    fake.rateLimitNext = 2;
    const { space } = await client.get<{ space: { name: string } }>('');
    expect(space.name).toBe('Designed For Life');
    expect(fake.calls).toHaveLength(3);
  });

  it('gives up after the retry limit with an error that never contains the token', async () => {
    const { fake, client } = setup();
    fake.rateLimitNext = 99;
    const error = await client.get('/stories').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(MapiError);
    expect(String(error)).toContain('GET /stories failed with 429');
    expect(String(error)).not.toContain('personal-token');
  });

  it('spaces requests out to stay under the rate limit', async () => {
    const fake = new FakeStoryblok();
    const waits: number[] = [];
    const client = new MapiClient({ spaceId: '1', token: 't', fetchFn: fake.fetch, minIntervalMs: 350, sleep: async (ms) => void waits.push(ms) });
    await client.get('');
    await client.get('');
    expect(waits.length).toBeGreaterThan(0);
    expect(Math.max(...waits)).toBeLessThanOrEqual(350);
  });
});

describe('images', () => {
  it('finds every WordPress image in the content once', () => {
    const urls = collectImageUrls(allFixtures.map((story) => story.content));
    expect(urls.length).toBeGreaterThan(150);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every((url) => url.startsWith(`${WP}/`) || url.startsWith('/fixtures-media/'))).toBe(true);
  });

  it('names each image after its WordPress folder date, so same-named files never collide', () => {
    expect(assetName(`${WP}/2024/02/Screenshot-2024-02-04-120935.png`)).toBe('2024-02-screenshot-2024-02-04-120935.png');
    expect(assetName(`${WP}/2022/04/Louis%20%26%20Delphine.JPG`)).toBe('2022-04-louis-delphine.jpg');
    expect(assetName(`${WP}/2022/04/a.jpg`)).not.toBe(assetName(`${WP}/2023/01/a.jpg`));
  });

  it('uploads with the measured size, skips ones already uploaded, and reports failures without stopping', async () => {
    const { fake, client } = setup();
    const urls = [`${WP}/2024/02/one.png`, `${WP}/2024/02/two.png`, `${WP}/2024/02/gone.png`];
    fake.missingImages.add(urls[2]!);

    const first = await migrateAssets({ client, region: 'eu', urls, fetchFn: fake.fetch });
    expect(first.uploaded).toEqual(urls.slice(0, 2));
    expect(first.failed).toEqual([{ url: urls[2], reason: 'download failed with 404' }]);
    expect(first.assets.get(urls[0]!)!.filename).toMatch(/^https:\/\/a\.storyblok\.com\/f\/123\/2x3\/.+\/2024-02-one\.png$/);
    expect(fake.calls.filter((call) => call.path.endsWith('/finish_upload'))).toHaveLength(2);

    const second = await migrateAssets({ client, region: 'eu', urls: urls.slice(0, 2), fetchFn: fake.fetch });
    expect(second.uploaded).toEqual([]);
    expect(second.reused).toEqual(urls.slice(0, 2));
    expect(fake.uploads).toHaveLength(2);
  });

  it('stops instead of uploading everything twice when existing images do not match by name', async () => {
    const { fake, client } = setup();
    fake.assets.push({ id: 1, filename: 'https://a.storyblok.com/f/123/2x3/h/renamed-by-storyblok.png' });
    const error = await migrateAssets({ client, region: 'eu', urls: [`${WP}/2024/02/one.png`], fetchFn: fake.fetch }).catch((caught: unknown) => caught);
    expect(String(error)).toContain('Stopped so nothing is uploaded twice');
    expect(fake.uploads).toEqual([]);
  });

  it('uploads images kept in the project as well as WordPress ones', async () => {
    const { fake, client } = setup();
    const local = '/fixtures-media/testimonials/back-pain-client.jpg';
    expect(collectImageUrls({ photo: { filename: local }, other: `${WP}/2024/02/one.png` })).toEqual([local, `${WP}/2024/02/one.png`]);

    const reads: string[] = [];
    const result = await migrateAssets({ client, region: 'eu', urls: [local], fetchFn: fake.fetch, readLocal: async (ref) => (reads.push(ref), TINY_PNG) });
    expect(reads).toEqual([local]);
    expect(result.assets.get(local)!.filename).toMatch(/\/2x3\/.+\/site-testimonials-back-pain-client\.jpg$/);
    expect(rewriteAssetUrls({ photo: { filename: local, alt: 'x' } }, result.assets).photo.filename).toBe(result.assets.get(local)!.filename);
  });

  it('points content at the new images, giving asset fields their library id', () => {
    const old = `${WP}/2024/02/one.png`;
    const assets = new Map([[old, { id: 7, filename: 'https://a.storyblok.com/f/123/2x3/h/2024-02-one.png' }]]);
    const content = {
      cover_image: { id: null, filename: old, alt: 'Louis' },
      body: { type: 'doc', content: [{ type: 'image', attrs: { src: old, alt: 'x' } }] },
      untouched: `${WP}/2024/02/other.png`,
    };

    const rewritten = rewriteAssetUrls(content, assets);
    expect(rewritten.cover_image).toEqual({ id: 7, filename: 'https://a.storyblok.com/f/123/2x3/h/2024-02-one.png', alt: 'Louis' });
    expect(rewritten.body.content[0]!.attrs.src).toBe('https://a.storyblok.com/f/123/2x3/h/2024-02-one.png');
    expect(rewritten.untouched).toBe(`${WP}/2024/02/other.png`);
    expect(content.cover_image.filename).toBe(old);
  });
});

describe('stories', () => {
  it('imports pages first, then posts and videos oldest first', () => {
    const plan = planStories(allFixtures);
    const keys = plan.map((story) => story.key);
    expect(keys.slice(0, 3)).toEqual(['site-settings', 'home', 'coaching']);
    const videos = keys.filter((key) => key.startsWith('videos/'));
    expect(videos).toEqual(['videos/grounding', 'videos/strength-after-40', 'videos/eldoa-lower-back']);
    expect(plan.find((story) => story.key === 'blog/')).toMatchObject({ folder: 'blog', isStartpage: true });
    expect(plan.find((story) => story.key === 'home')).toMatchObject({ folder: null, path: '/' });
  });

  it('creates folders and every story published, then links story references by uuid', async () => {
    const { fake, client } = setup();
    const result = await importStories({ client, stories: allFixtures });

    expect(result.folders.created).toEqual(['blog', 'videos']);
    expect(result.created).toHaveLength(allFixtures.length);
    expect(fake.stories.find((story) => story.full_slug === 'blog')).toMatchObject({ is_folder: true, default_root: 'post' });
    expect(fake.story('blog/')).toMatchObject({ is_startpage: true, published: true });
    expect(fake.story('blog/mastering-movement-mobility-and-flexibility')).toMatchObject({ published: true });
    expect(fake.story('home')).toMatchObject({ path: '/' });

    const nav = (fake.story('site-settings')!.content as { navigation: { label: string; link: { id?: string } }[] }).navigation;
    expect(nav.find((item) => item.label === 'Videos')!.link.id).toBe('uuid-training-videos');
  });

  it('updates the same stories when run again instead of making copies', async () => {
    const { fake, client } = setup();
    await importStories({ client, stories: allFixtures });
    const count = fake.stories.length;

    const again = await importStories({ client, stories: allFixtures });
    expect(again.created).toEqual([]);
    expect(again.updated).toHaveLength(allFixtures.length);
    expect(again.folders.existing).toEqual(['blog', 'videos']);
    expect(fake.stories).toHaveLength(count);
  });

  it('reports a story Storyblok refuses and still imports the rest', async () => {
    const { fake, client } = setup();
    fake.invalidSlugs.add('home');
    const result = await importStories({ client, stories: allFixtures });

    expect(result.failed).toEqual([{ key: 'home', reason: expect.stringContaining('failed with 422') }]);
    expect(result.created).toHaveLength(allFixtures.length - 1);
    expect(fake.story('about')).toMatchObject({ published: true });
  });

  it('changes nothing in a dry run', async () => {
    const { fake, client } = setup();
    const result = await importStories({ client, stories: allFixtures, dryRun: true });
    expect(result.created).toHaveLength(allFixtures.length);
    expect(fake.calls.every((call) => call.method === 'GET')).toBe(true);
  });

  it('leaves links it cannot resolve as they are', () => {
    const content = { link: { linktype: 'story', cached_url: 'nowhere' } };
    expect(linkStoryIds(content, new Map())).toEqual(content);
  });
});

describe('space settings', () => {
  it('pushes the block library and removes only the demo blocks', async () => {
    const { fake, client } = setup();
    fake.components.push({ id: 1, name: 'grid' }, { id: 2, name: 'teaser' }, { id: 3, name: 'something_custom' });

    const plan = await syncSchema(client);
    expect(plan.create.map((component) => component.name)).toContain('post');
    expect(await removeDemoComponents(client)).toEqual(['grid', 'teaser']);
    expect(fake.components.map((component) => component.name)).toContain('something_custom');
  });

  it('creates the public and preview tokens only when missing', async () => {
    const { fake, client } = setup();
    fake.apiKeys.push({ id: 1, access: 'private', name: 'Preview', token: 'existing-preview' });

    const tokens = await ensureAccessTokens(client);
    expect(tokens.previewToken).toBe('existing-preview');
    expect(tokens.publicToken).toMatch(/^token-/);
    expect(tokens.created).toEqual(['Live website (published content)']);
  });

  it('sets the preview URL and one webhook per deploy hook, without duplicates', async () => {
    const { fake, client } = setup();
    await setPreviewUrl(client, 'https://designed-for-life-preview.pages.dev');
    expect(fake.space.domain).toBe('https://designed-for-life-preview.pages.dev/');

    const hooks = [{ name: 'Rebuild live site', endpoint: 'https://api.cloudflare.com/hook/live' }];
    expect((await ensureWebhooks(client, hooks)).created).toEqual(['Rebuild live site']);
    expect((await ensureWebhooks(client, hooks)).unchanged).toEqual(['Rebuild live site']);
    expect(fake.webhooks[0]).toMatchObject({ actions: ['story.published', 'story.unpublished', 'story.deleted', 'story.moved'], activated: true });

    const moved = await ensureWebhooks(client, [{ name: 'Rebuild live site', endpoint: 'https://api.cloudflare.com/hook/new' }]);
    expect(moved.updated).toEqual(['Rebuild live site']);
    expect(fake.webhooks).toHaveLength(1);
  });
});

describe('env file and region', () => {
  it('fills an empty value, uncomments a commented one, and never overwrites a filled one', () => {
    expect(updateEnvText('A=1\nSTORYBLOK_PUBLIC_TOKEN=\n', 'STORYBLOK_PUBLIC_TOKEN', 'abc', { onlyIfEmpty: true })).toBe('A=1\nSTORYBLOK_PUBLIC_TOKEN=abc\n');
    expect(updateEnvText('# STORYBLOK_REGION=eu\n', 'STORYBLOK_REGION', 'us')).toBe('STORYBLOK_REGION=us\n');
    expect(updateEnvText('STORYBLOK_PUBLIC_TOKEN=keep\n', 'STORYBLOK_PUBLIC_TOKEN', 'new', { onlyIfEmpty: true })).toBe('STORYBLOK_PUBLIC_TOKEN=keep\n');
    expect(updateEnvText('A=1', 'B', '2')).toBe('A=1\nB=2\n');
  });

  it('reads content from the API for the space region', () => {
    expect(readConfig({ STORYBLOK_PUBLIC_TOKEN: 't' }).apiBase).toBe('https://api.storyblok.com/v2/cdn');
    expect(readConfig({ STORYBLOK_PUBLIC_TOKEN: 't', STORYBLOK_REGION: 'US' }).apiBase).toBe('https://api-us.storyblok.com/v2/cdn');
    expect(() => readConfig({ STORYBLOK_PUBLIC_TOKEN: 't', STORYBLOK_REGION: 'mars' })).toThrow(/STORYBLOK_REGION/);
  });
});
