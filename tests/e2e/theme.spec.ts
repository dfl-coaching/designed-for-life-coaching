import { THEME_STORAGE_KEY } from '../../src/lib/theme';
import { expect, test } from './fixtures';

test.describe('theme toggle', () => {
  test('switches to the navy theme and remembers the choice across pages', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    const toggle = page.getByRole('button', { name: 'Dark theme' });

    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await toggle.click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(background).toBe('rgb(11, 31, 58)'); // navy

    await page.goto('/about/');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('works from the keyboard', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Dark theme' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

test.describe('device preference', () => {
  test.describe('dark device', () => {
    test.use({ colorScheme: 'dark' });

    test('opens in the dark theme', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true');
    });
  });

  test.describe('light device', () => {
    test.use({ colorScheme: 'light' });

    test('opens in the light theme', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });
  });

  test('follows the device live when it switches while the page is open', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');

    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('a choice made with the toggle lasts for the visit, then the device decides again', async ({ page, context }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await page.getByRole('button', { name: 'Dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // The device switching doesn't override what the visitor just picked.
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // A new visit (new tab) follows the device again.
    const next = await context.newPage();
    await next.emulateMedia({ colorScheme: 'dark' });
    await next.goto('/');
    await expect(next.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('clears a permanent choice saved by the old version of the site', async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, 'light'), THEME_STORAGE_KEY);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

test.describe('blog article images', () => {
  test('all share one frame size, with a border and shadow', async ({ page }) => {
    await page.goto('/blog/mastering-movement-mobility-and-flexibility/');
    const images = page.locator('article .prose img');
    await expect(images).toHaveCount(6);
    const boxes = await images.evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return { w: Math.round(r.width), h: Math.round(r.height), border: s.borderTopWidth, shadow: s.boxShadow };
      }),
    );
    const [first] = boxes;
    for (const box of boxes) {
      expect(box).toMatchObject({ w: first?.w, h: first?.h, border: '2px' });
      expect(box.shadow).not.toBe('none');
    }
  });
});
