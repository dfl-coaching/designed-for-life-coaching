import { expect, test } from './fixtures';

const overlay = 'html[data-intro="play"]';

test.describe('first-visit intro', () => {
  test.use({ skipIntro: false });

  test('plays once, then gets out of the way', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator(overlay)).toHaveCount(1);
    // The page is usable underneath from the start: the overlay is hidden from
    // assistive technology and lets clicks through.
    await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
    await expect(page.locator(overlay)).toHaveCount(0, { timeout: 4000 });

    await page.goto('/about/');
    await expect(page.locator(overlay)).toHaveCount(0);
  });

  test('a key press skips it straight away', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator(overlay)).toHaveCount(1);

    await page.keyboard.press('Tab');

    await expect(page.locator(overlay)).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  });
});

test.describe('reduced motion', () => {
  test.use({ skipIntro: false, reducedMotion: 'reduce' });

  test('never shows the intro', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator(overlay)).toHaveCount(0);
  });

  test('turns off page transitions', async ({ page }) => {
    await page.goto('/');
    const transitionsEnabled = await page.evaluate(() =>
      [...document.styleSheets].some((sheet) => {
        try {
          return [...sheet.cssRules].some((rule) => rule instanceof CSSMediaRule && rule.media.mediaText.includes('no-preference') && rule.cssText.includes('@view-transition') && matchMedia(rule.media.mediaText).matches);
        } catch {
          return false;
        }
      }),
    );
    expect(transitionsEnabled).toBe(false);
  });
});
