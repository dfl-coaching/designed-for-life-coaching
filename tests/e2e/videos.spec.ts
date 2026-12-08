import { expect, test } from './fixtures';

test.describe('training videos', () => {
  test('have their own page in the menu, listing every video', async ({ page, isMobile }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: /main/i });
    if (isMobile) await nav.getByRole('button', { name: 'Menu' }).click();
    await nav.getByRole('link', { name: 'Videos' }).click();

    await expect(page).toHaveURL(/\/training-videos\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Training videos' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(3);
  });

  test('show "Coming soon" until a video is added, without a player that cannot play', async ({ page }) => {
    await page.goto('/training-videos/');
    await expect(page.getByText('Coming soon')).toHaveCount(3);
    await expect(page.locator('main video, main iframe')).toHaveCount(0);
  });

  test('the Coaching page shows a few and links to the full page', async ({ page }) => {
    await page.goto('/coaching/');
    const section = page.getByRole('region', { name: 'Training videos' });
    await expect(section.getByRole('article')).toHaveCount(3);
    await section.getByRole('link', { name: 'See all training videos' }).click();
    await expect(page).toHaveURL(/\/training-videos\/$/);
  });
});

test.describe('header with the Videos link', () => {
  test.use({ viewport: { width: 1180, height: 800 } });

  test('keeps the full menu on one line at the smallest desktop width', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    const height = await page.getByRole('banner').evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeLessThan(100);
  });
});
