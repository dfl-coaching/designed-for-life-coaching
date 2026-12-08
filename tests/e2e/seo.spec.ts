import { SAMPLE_POST, expect, test } from './fixtures';

const jsonLd = async (page: import('@playwright/test').Page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text) as Record<string, unknown>);

test.describe('search engines', () => {
  test('every page tells Google about the Milton Keynes business', async ({ page }) => {
    for (const path of ['/', '/coaching/', '/personal-trainer-milton-keynes/']) {
      await page.goto(path);
      const graph = (await jsonLd(page)).flatMap((data) => (data['@graph'] as Record<string, unknown>[]) ?? []);
      expect(graph.find((node) => node['@id'] === 'https://www.designedforlifecoaching.com/#business')).toMatchObject({
        address: { postalCode: 'MK5 8HL', addressLocality: 'Milton Keynes' },
      });
    }
  });

  test('the home page title and description name Milton Keynes', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Personal Trainer Milton Keynes/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Milton Keynes.*KISS Gyms/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.designedforlifecoaching.com/');
  });

  test('the Milton Keynes page says where sessions are and links from every footer', async ({ page }) => {
    await page.goto('/about/');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Personal trainer in Milton Keynes' }).click();
    await expect(page).toHaveURL(/\/personal-trainer-milton-keynes\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Personal trainer in Milton Keynes for adults over 40');
    await expect(page.getByRole('main').getByText('Unit 1, 1 Roebuck Way, Knowlhill', { exact: false }).first()).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', { name: /Get directions/ })).toHaveAttribute('href', /google\.com\/maps/);
  });

  test('blog posts are marked up as articles', async ({ page }) => {
    await page.goto(SAMPLE_POST.path);
    const article = (await jsonLd(page)).find((data) => data['@type'] === 'BlogPosting');
    expect(article).toMatchObject({ headline: SAMPLE_POST.title, datePublished: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/) });
  });

  test('the sitemap lists the Milton Keynes page', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('https://www.designedforlifecoaching.com/personal-trainer-milton-keynes/');
  });
});
