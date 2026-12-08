import { whatsappUrl } from '../../src/lib/whatsapp';
import { expect, test } from './fixtures';

const WHATSAPP = whatsappUrl();

test.describe('value cards', () => {
  test('flip to reveal the value, and back again', async ({ page }) => {
    await page.goto('/about/');
    const values = page.locator('#values');
    const card = values.getByRole('button', { name: 'Real whole food first' });

    // The description is exposed to screen readers only while the card is flipped.
    const description = page.locator(`[id="${await card.getAttribute('aria-controls')}"]`);

    await expect(values.getByRole('button')).toHaveCount(6);
    await expect(card).toHaveAttribute('aria-expanded', 'false');
    await expect(description).toHaveAttribute('hidden');

    await card.click();
    await expect(card).toHaveAttribute('aria-expanded', 'true');
    await expect(description).not.toHaveAttribute('hidden');
    await expect(description).toHaveText(/no fad diets/i);

    await card.click();
    await expect(card).toHaveAttribute('aria-expanded', 'false');
    await expect(description).toHaveAttribute('hidden');
  });

  test('flip from the keyboard', async ({ page }) => {
    await page.goto('/about/');
    const card = page.locator('#values').getByRole('button', { name: 'Work in, not just out' });

    await card.focus();
    await page.keyboard.press('Enter');
    await expect(card).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Space');
    await expect(card).toHaveAttribute('aria-expanded', 'false');
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('still reveal the value, without the 3D flip', async ({ page }) => {
      await page.goto('/about/');
      const card = page.locator('#values').getByRole('button', { name: 'Movement builds strength' });
      await card.click();
      await expect(card).toHaveAttribute('aria-expanded', 'true');
      const transform = await card.locator('xpath=ancestor::li').locator('[aria-hidden="true"]').first().evaluate((el) => getComputedStyle(el).transform);
      expect(transform).toBe('none');
    });
  });
});

test('coaches sit side by side on larger screens and stack on phones', async ({ page, isMobile }) => {
  await page.goto('/about/');
  const louis = page.getByRole('heading', { level: 3, name: 'Louis Dutch' });
  const delphine = page.getByRole('heading', { level: 3, name: 'Delphine Wolfe' });
  const [a, b] = [await louis.boundingBox(), await delphine.boundingBox()];

  expect(a && b).toBeTruthy();
  if (isMobile) expect(b!.y).toBeGreaterThan(a!.y + a!.height);
  else expect(Math.abs(a!.y - b!.y)).toBeLessThan(4);
});

test('the main call to action opens WhatsApp in a new tab', async ({ page }) => {
  await page.goto('/');
  const cta = page.getByRole('link', { name: /connect on whatsapp/i }).first();

  await expect(cta).toHaveAttribute('href', WHATSAPP);
  await expect(cta).toHaveAttribute('target', '_blank');
  await expect(page.getByRole('link', { name: /book a free call/i })).toHaveCount(0);
});

test('menu starts with About and links to WhatsApp', async ({ page, isMobile }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  if (isMobile) await nav.getByRole('button', { name: 'Menu' }).click();

  const labels = await nav.getByRole('link').allInnerTexts();
  expect(labels[0]).toBe('About');
  expect(labels).not.toContain('Our values');
  await expect(nav.getByRole('link', { name: /connect on whatsapp/i })).toHaveAttribute('href', WHATSAPP);
});

test('blog posts show no dates', async ({ page }) => {
  await page.goto('/blog/');
  await expect(page.locator('main time')).toHaveCount(0);
  await page.getByRole('link').filter({ hasText: 'Mastering Movement' }).first().click();
  await expect(page.locator('main time')).toHaveCount(0);
});

test('every WhatsApp link on the site uses the number and message from src/lib/whatsapp.ts', async ({ page }) => {
  for (const path of ['/', '/about/', '/coaching/', '/client-stories/', '/contact/']) {
    await page.goto(path);
    const hrefs = await page.locator('a[href*="wa.me"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(href).toBe(WHATSAPP);
  }
});
