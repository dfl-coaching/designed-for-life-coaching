import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Reads the palette straight from globals.css, so changing a colour there re-checks
 * every pairing the site relies on against WCAG 2.2 AA.
 */
const css = readFileSync(fileURLToPath(new URL('../../src/app/globals.css', import.meta.url)), 'utf8');

function token(name: string): string {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match?.[1]) throw new Error(`--${name} is not a 6-digit hex colour in globals.css`);
  return match[1];
}

function luminance(hex: string): number {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

const TEXT = 4.5; // WCAG 1.4.3
const UI = 3; // WCAG 1.4.11: control borders, focus indicators, state indicators
const WHITE = '#ffffff';

const pairs: [description: string, foreground: string, background: string, minimum: number][] = [
  ['body text on page background', token('color-text'), token('color-bg'), TEXT],
  ['body text on tinted sections', token('color-text'), token('color-sky-100'), TEXT],
  ['muted text on page background', token('color-muted'), token('color-bg'), TEXT],
  ['muted text on tinted sections', token('color-muted'), token('color-sky-100'), TEXT],
  ['links on page background', token('color-navy-700'), token('color-bg'), TEXT],
  ['links on tinted sections', token('color-navy-700'), token('color-sky-100'), TEXT],
  ['button text on navy', WHITE, token('color-navy-700'), TEXT],
  ['button text on hover navy', WHITE, token('color-navy-600'), TEXT],
  ['text on dark sections', token('dark-text'), token('color-navy-900'), TEXT],
  ['muted text on dark sections', token('dark-muted'), token('color-navy-900'), TEXT],
  ['links and buttons on dark sections', token('color-sky'), token('color-navy-900'), TEXT],
  ['focus ring on light surfaces', token('color-navy-700'), token('color-bg'), UI],
  ['focus ring on dark surfaces', token('color-amber'), token('color-navy-900'), UI],
  ['form control borders', token('color-border-strong'), WHITE, UI],
  ['current-page indicator in the menu', token('color-navy-700'), token('color-bg'), UI],

  // Dark theme
  ['dark theme: text on page', token('theme-dark-text'), token('theme-dark-bg'), TEXT],
  ['dark theme: text on cards and tinted sections', token('theme-dark-text'), token('theme-dark-surface'), TEXT],
  ['dark theme: muted text on page', token('theme-dark-muted'), token('theme-dark-bg'), TEXT],
  ['dark theme: muted text on cards', token('theme-dark-muted'), token('theme-dark-surface'), TEXT],
  ['dark theme: links on page', token('color-sky'), token('theme-dark-bg'), TEXT],
  ['dark theme: links on cards', token('color-sky'), token('theme-dark-surface'), TEXT],
  ['dark theme: button text on sky', token('color-navy-900'), token('color-sky'), TEXT],
  ['dark theme: text on deep sections', token('theme-dark-text'), token('theme-dark-deep'), TEXT],
  ['dark theme: focus ring on page', token('color-amber'), token('theme-dark-bg'), UI],
  ['dark theme: focus ring on cards', token('color-amber'), token('theme-dark-surface'), UI],
  ['dark theme: text on value cards', token('theme-dark-text'), token('theme-dark-card'), TEXT],
  ['dark theme: muted text on value cards', token('theme-dark-muted'), token('theme-dark-card'), TEXT],
  ['dark theme: icons on value cards', token('color-sky'), token('theme-dark-card'), UI],
  ['light theme: icons on value cards', token('color-navy-700'), token('color-card'), UI],
  ['flipped card text (both themes)', token('color-navy-900'), WHITE, TEXT],
  ['flipped card title (both themes)', token('color-navy-700'), WHITE, TEXT],
  ['"Tap to reveal" (light theme)', WHITE, token('color-navy-700'), TEXT],
  ['"Tap to reveal" (dark theme)', WHITE, token('color-navy-600'), TEXT],
];

describe('colour contrast (WCAG 2.2 AA)', () => {
  it.each(pairs)('%s', (_description, foreground, background, minimum) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(minimum);
  });
});
