import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { PAGES, expect, test } from './fixtures';

/**
 * Automated WCAG 2.2 AA checks. axe catches roughly a third to half of real issues,
 * so these sit alongside the manual checklist in the README rather than replacing it.
 */
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  // A readable summary beats a 500-line object dump when this fails in CI.
  const summary = violations.map((violation) => `${violation.id}: ${violation.help} (${violation.nodes.map((node) => node.target.join(' ')).join(', ')})`);
  expect(summary).toEqual([]);
}

test.describe('WCAG 2.2 AA (axe)', () => {
  for (const path of PAGES) {
    test(`${path} has no detectable violations`, async ({ page }) => {
      await page.goto(path);
      await expectNoViolations(page);
    });
  }

  test('the open mobile menu has no detectable violations', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'The menu only collapses on small screens');
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    await expectNoViolations(page);
  });

  test('form feedback has no detectable violations', async ({ page }) => {
    await page.route('https://assets.mailerlite.com/**', (route) => route.abort());
    await page.goto('/');
    const form = page.getByRole('form', { name: /healthy advice/i });
    await form.getByLabel('Email address').fill('reader@example.com');
    await form.getByRole('button', { name: 'Sign me up' }).click();
    await expect(page.getByRole('status').filter({ hasText: /didn.t go through/i })).toBeVisible();
    await expectNoViolations(page);
  });
});

test.describe('WCAG 2.2 AA in the dark theme (axe)', () => {
  test.use({ theme: 'dark' });

  for (const path of PAGES) {
    test(`${path} has no detectable violations`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expectNoViolations(page);
    });
  }
});

test.describe('reflow and text spacing', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const path of PAGES) {
    test(`${path} reflows at 320px without sideways scrolling (1.4.10)`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test('content survives increased text spacing (1.4.12)', async ({ page }) => {
    await page.goto('/');
    await page.addStyleTag({
      content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
    });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

test.describe('keyboard', () => {
  test('focus is always visible and never hidden behind the open menu (2.4.7, 2.4.11)', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'The overlaying menu only exists on small screens');
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await nav.getByRole('button', { name: 'Menu' }).focus();
    await page.keyboard.press('Enter');
    await expect(nav.getByRole('link', { name: 'About' })).toBeVisible();

    // Tab through every menu link and beyond: the menu must close once focus leaves it.
    const links = await nav.getByRole('link').count();
    for (let index = 0; index <= links; index++) await page.keyboard.press('Tab');

    await expect(nav.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
    const focused = page.locator(':focus');
    await expect(focused).toBeInViewport();
    expect(await focused.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe('none');
  });
});
