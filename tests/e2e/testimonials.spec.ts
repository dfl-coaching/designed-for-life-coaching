import { expect, test } from './fixtures';

const STRIP = { name: /in their own words: moving strip/i };

test.describe('testimonial cards', () => {
  test.use({ reducedMotion: 'reduce' });

  test('fit their own quote: a short quote gets a smaller card than a long one', async ({ page, isMobile }) => {
    await page.goto('/client-stories/');
    const cards = page.getByRole('region', STRIP).locator('li:not([inert]) figure');
    const short = await cards.filter({ hasText: 'Alexa' }).boundingBox();
    const long = await cards.filter({ hasText: 'Peter' }).boundingBox();

    expect(short!.height).toBeLessThan(long!.height);
    if (!isMobile) expect(short!.width).toBeLessThan(long!.width);
  });

  test('cut long quotes short on phones, with a button to read the rest', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Phones only: wider screens show every quote in full.');
    await page.goto('/client-stories/');
    const card = page.getByRole('region', STRIP).locator('li:not([inert]) figure').filter({ hasText: 'Suman' });
    const button = card.getByRole('button', { name: /read more/i });
    const before = (await card.boundingBox())!.height;

    await button.click();
    await expect(card.getByRole('button', { name: /show less/i })).toHaveAttribute('aria-expanded', 'true');
    expect((await card.boundingBox())!.height).toBeGreaterThan(before);
  });

  test('show long quotes in full on wider screens', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Wider screens only.');
    await page.goto('/client-stories/');
    const card = page.getByRole('region', STRIP).locator('li:not([inert]) figure').filter({ hasText: 'Suman' });
    await expect(card.getByRole('button', { name: /read more/i })).toBeHidden();
  });
});
