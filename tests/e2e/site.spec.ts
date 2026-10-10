import { expect, test, type Page } from '@playwright/test';

const PAGES = ['/', '/coaching/', '/about/', '/blog/', '/blog/why-strength-matters/', '/contact/', '/thank-you/'];

async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
}

test.describe('every page', () => {
  for (const path of PAGES) {
    test(`${path} has exactly one h1 and fits the screen`, async ({ page }) => {
      const response = await page.goto(path);

      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toBeVisible();
      expect(await hasHorizontalOverflow(page)).toBe(false);
    });
  }
});

test('internal links all lead to real pages', async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    const hrefs = await page.locator('a[href^="/"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
    hrefs.map((href) => href.split('#')[0]!).forEach((href) => seen.add(href));
  }

  for (const href of seen) {
    const response = await request.get(href);
    expect(response.status(), `${href} should exist`).toBe(200);
  }
});

test('blog listing links through to the article', async ({ page }) => {
  await page.goto('/blog/');
  await page.getByRole('link', { name: 'Why strength matters as we age' }).click();

  await expect(page).toHaveURL(/\/blog\/why-strength-matters\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Why strength matters as we age' })).toBeVisible();
});

test('newsletter form posts to the configured provider', async ({ page }) => {
  await page.goto('/');
  const form = page.locator('form').filter({ has: page.getByLabel('Email address') }).first();

  await expect(form).toHaveAttribute('action', /^https:\/\//);
  await expect(form.getByLabel('Email address')).toHaveAttribute('type', 'email');
});

test.describe('newsletter signup (MailerLite)', () => {
  const MAILERLITE = 'https://assets.mailerlite.com/**';

  test('sends in the background and confirms inline', async ({ page }) => {
    const bodies: string[] = [];
    await page.route(MAILERLITE, async (route) => {
      bodies.push(route.request().postData() ?? '');
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' });
    });
    await page.goto('/');
    const form = page.getByRole('form', { name: /healthy advice/i });

    await form.getByLabel('Email address').fill('reader@example.com');
    await form.getByRole('button', { name: 'Sign me up' }).click();

    await expect(page.getByRole('status').filter({ hasText: /check your inbox/i })).toBeVisible();
    await expect(form).toBeHidden();
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toContain('name="fields[email]"');
    expect(bodies[0]).toContain('reader@example.com');
  });

  test('keeps the form and explains when sending fails', async ({ page }) => {
    await page.route(MAILERLITE, (route) => route.abort('internetdisconnected'));
    await page.goto('/');
    const form = page.getByRole('form', { name: /healthy advice/i });

    await form.getByLabel('Email address').fill('reader@example.com');
    await form.getByRole('button', { name: 'Sign me up' }).click();

    await expect(page.getByRole('status').filter({ hasText: /didn.t go through/i })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Sign me up' })).toBeEnabled();
  });

  test('does not send an invalid email address', async ({ page }) => {
    let sent = false;
    await page.route(MAILERLITE, (route) => {
      sent = true;
      return route.abort();
    });
    await page.goto('/');
    const form = page.getByRole('form', { name: /healthy advice/i });

    await form.getByLabel('Email address').fill('not-an-email');
    await form.getByRole('button', { name: 'Sign me up' }).click();

    await expect(form.getByLabel('Email address')).toHaveJSProperty('validity.valid', false);
    expect(sent).toBe(false);
  });
});

test('skip link moves keyboard users past the header', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');

  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
});

test.describe('mobile menu', () => {
  test.skip(({ isMobile }) => !isMobile, 'The menu only collapses on small screens');

  test('opens, closes with Escape and leads to the chosen page', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    const toggle = nav.getByRole('button', { name: 'Menu' });

    await expect(nav.getByRole('link', { name: 'About' })).toBeHidden();
    await toggle.click();
    await expect(nav.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
    await expect(nav.getByRole('link', { name: 'About' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(nav.getByRole('link', { name: 'About' })).toBeHidden();

    await nav.getByRole('button', { name: 'Menu' }).click();
    await nav.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(nav.locator('a[aria-current="page"]')).toHaveText('About');
  });
});
