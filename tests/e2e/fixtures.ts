import { test as base, expect } from '@playwright/test';
import { INTRO_SESSION_KEY } from '../../src/lib/intro';
import { THEME_STORAGE_KEY, type Theme } from '../../src/lib/theme';

type Options = {
  /** Skip the first-visit intro so tests start on a settled page. Defaults to true. */
  skipIntro: boolean;
  /** Start in this theme, as if the visitor had chosen it. Unset follows the system setting. */
  theme: Theme | undefined;
};

export const test = base.extend<Options>({
  skipIntro: [true, { option: true }],
  theme: [undefined, { option: true }],
  page: async ({ page, skipIntro, theme }, use) => {
    if (skipIntro) {
      await page.addInitScript((key) => sessionStorage.setItem(key, '1'), INTRO_SESSION_KEY);
    }
    if (theme) {
      await page.addInitScript(([key, value]) => sessionStorage.setItem(key, value), [THEME_STORAGE_KEY, theme] as const);
    }
    await use(page);
  },
});

export { expect };

export const SAMPLE_POST = { path: '/blog/mastering-movement-mobility-and-flexibility/', title: 'Mastering Movement: Mobility and Flexibility' };

export const PAGES = [
  '/',
  '/coaching/',
  '/client-stories/',
  '/training-videos/',
  '/about/',
  '/blog/',
  SAMPLE_POST.path,
  '/contact/',
  '/personal-trainer-milton-keynes/',
  '/thank-you/',
  '/privacy-policy/',
];
