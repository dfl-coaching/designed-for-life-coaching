import { expect, test } from './fixtures';

test.describe('client stories strip', () => {
  test('moves, and the visitor can pause and resume it', async ({ page }) => {
    await page.goto('/client-stories/');
    const track = page.getByRole('region', { name: 'In their own words: moving strip' }).getByRole('list');
    const pause = page.getByRole('button', { name: /pause moving testimonials/i });

    await expect(track).toHaveCSS('animation-play-state', 'running');
    await pause.click();
    await expect(page.getByRole('button', { name: /play moving testimonials/i })).toBeVisible();
    await expect(track).toHaveCSS('animation-play-state', 'paused');

    await page.getByRole('button', { name: /play moving testimonials/i }).click();
    await expect(track).toHaveCSS('animation-play-state', 'running');
  });

  test('pauses while the pointer is over it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'No hover on touch screens');
    await page.goto('/client-stories/');
    const region = page.getByRole('region', { name: 'In their own words: moving strip' });
    await region.hover();
    await expect(region.getByRole('list')).toHaveCSS('animation-play-state', 'paused');
  });

  test('reads each testimonial once to screen readers', async ({ page }) => {
    await page.goto('/client-stories/');
    const region = page.getByRole('region', { name: 'In their own words: moving strip' });
    // The loop's duplicate cards are aria-hidden, so only the nine real ones are list items.
    await expect(region.getByRole('listitem')).toHaveCount(9);
  });

  test('shows a story without a name, with its detail line and photo', async ({ page }) => {
    await page.goto('/client-stories/');
    const card = page.getByRole('region', { name: 'In their own words: moving strip' }).getByRole('listitem').filter({ hasText: 'my lower back pain' });
    await expect(card.getByText('Lower back pain, back in the gym')).toBeVisible();
    await expect(card.getByRole('img', { name: 'Louis with a client at KISS Gyms Milton Keynes' })).toBeVisible();
  });

  test('keeps the same pace however many stories there are', async ({ page }) => {
    await page.goto('/client-stories/');
    const track = page.getByRole('region', { name: 'In their own words: moving strip' }).getByRole('list');
    // 9 stories x 10s per card.
    await expect(track).toHaveCSS('animation-duration', '90s');
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('stays still as a swipeable row', async ({ page }) => {
      await page.goto('/client-stories/');
      const track = page.getByRole('region', { name: 'In their own words: moving strip' }).getByRole('list');
      await expect(track).toHaveCSS('animation-name', 'none');
    });
  });
});

test('About leads with the 40+ focus, then the coaches', async ({ page }) => {
  await page.goto('/about/');
  const focus = page.getByText(/coaching for adults over 40/i).first();
  await expect(focus).toBeVisible();

  const focusBox = await focus.boundingBox();
  const coachBox = await page.getByRole('heading', { level: 3, name: 'Louis Dutch' }).boundingBox();
  expect(focusBox!.y).toBeLessThan(coachBox!.y);
});

test('WhatsApp prompt and newsletter sit side by side on larger screens', async ({ page, isMobile }) => {
  await page.goto('/about/');
  const ready = await page.getByRole('heading', { level: 2, name: 'Ready when you are' }).boundingBox();
  const advice = await page.getByRole('heading', { level: 2, name: 'Healthy advice, once a week' }).boundingBox();

  if (isMobile) expect(advice!.y).toBeGreaterThan(ready!.y);
  else {
    expect(Math.abs(ready!.y - advice!.y)).toBeLessThan(24);
    expect(advice!.x).toBeGreaterThan(ready!.x + ready!.width);
  }
});

test('Coaching shows approach and services as one set of six flip cards', async ({ page }) => {
  await page.goto('/coaching/');
  const cards = page.locator('#how-we-coach').getByRole('button');
  await expect(cards).toHaveCount(6);
  await expect(page.getByRole('heading', { name: 'Our approach' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Our core services' })).toHaveCount(0);

  await cards.filter({ hasText: 'ELDOA for pain relief' }).click();
  await expect(cards.filter({ hasText: 'ELDOA for pain relief' })).toHaveAttribute('aria-expanded', 'true');
});

test('Blog opens straight onto the posts, with the title kept for screen readers', async ({ page }) => {
  await page.goto('/blog/');
  const title = page.getByRole('heading', { level: 1, name: 'Blog' });
  await expect(title).toHaveClass(/visually-hidden/);
  await expect(page.getByRole('heading', { name: 'Articles' })).toHaveCount(0);
  await expect(page.locator('main a[href^="/blog/"]').first()).toBeInViewport();
});

test.describe('home page stays short and focused on 40+', () => {
  test('leads with the 40+ badge and keeps text-heavy sections off the page', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('40+', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Our core services' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'The three pillars' })).toHaveCount(0);
    await expect(page.locator('#pillars').getByRole('button')).toHaveCount(3);
  });
});

test('coaches link to Instagram with an icon instead of "Follow" text', async ({ page }) => {
  await page.goto('/about/');
  const louis = page.getByRole('link', { name: /@dflcoaching/ });

  await expect(louis).toHaveAttribute('href', 'https://www.instagram.com/dflcoaching/');
  await expect(louis).toHaveAttribute('target', '_blank');
  await expect(louis.locator('svg')).toHaveCount(1);
  await expect(page.getByRole('link', { name: /@ecofitmum/ })).toBeVisible();
  await expect(page.getByText(/^Follow/)).toHaveCount(0);
});

test('Coaching cards sit in a 3 x 2 grid, followed by the bigger picture', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Cards stack on phones');
  await page.goto('/coaching/');
  const cards = page.locator('#how-we-coach li');
  const tops = await cards.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));

  expect(new Set(tops).size).toBe(2);
  expect(tops.filter((top) => top === tops[0])).toHaveLength(3);

  const how = await page.getByRole('heading', { name: 'How we coach' }).boundingBox();
  const bigger = await page.getByRole('heading', { name: 'We look at the bigger picture' }).boundingBox();
  expect(bigger!.y).toBeGreaterThan(how!.y);
});

test('cards with photos still flip', async ({ page }) => {
  await page.goto('/coaching/');
  const card = page.locator('#how-we-coach').getByRole('button', { name: 'Nutritional guidance' });
  await expect(page.locator('#how-we-coach img').first()).toBeAttached();
  await card.click();
  await expect(card).toHaveAttribute('aria-expanded', 'true');
});

test.describe('logo', () => {
  test('sits beside the site name, hidden from screen readers so the name is read once', async ({ page }) => {
    await page.goto('/');
    const home = page.getByRole('link', { name: /^Designed For Life/ });
    await expect(home).toBeVisible();
    await expect(home.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(home.locator('svg')).toBeVisible();
  });

  test('turns white in the dark theme', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Dark theme' }).click();
    const fill = await page.locator('header a[href="/"] svg path').first().evaluate((el) => getComputedStyle(el).fill);
    expect(fill).toBe('rgb(255, 255, 255)');
  });

  test('is used for the browser tab, home screen and link previews', async ({ page }) => {
    await page.goto('/blog/');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /icon\.svg/);
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /apple-icon\.png/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /share-image\.png$/);
  });
});

test.describe('header on a tablet', () => {
  test.use({ viewport: { width: 1000, height: 800 } });

  test('uses the Menu button so the links never wrap under the logo', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
    const height = await page.getByRole('banner').evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeLessThan(100);
  });
});

test.describe('header without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 800 } });

  test('shows the links instead of a Menu button that could not work', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'About' })).toBeVisible();
  });
});
