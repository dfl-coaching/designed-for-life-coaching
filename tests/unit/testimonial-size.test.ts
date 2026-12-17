import { describe, expect, it } from 'vitest';
import { isLongQuote, testimonialWidthRem } from '@/lib/testimonial-size';

describe('testimonialWidthRem', () => {
  it('gives short quotes the narrowest card', () => {
    expect(testimonialWidthRem('Brilliant coach.')).toBe(18);
  });

  it('widens the card as the quote gets longer', () => {
    const medium = testimonialWidthRem('a'.repeat(280));
    expect(medium).toBeGreaterThan(18);
    expect(medium).toBeLessThan(testimonialWidthRem('a'.repeat(500)));
  });

  it('never goes past the widest card', () => {
    expect(testimonialWidthRem('a'.repeat(5000))).toBe(40);
  });

  it('ignores surrounding whitespace', () => {
    expect(testimonialWidthRem(`  ${'a'.repeat(280)}\n`)).toBe(testimonialWidthRem('a'.repeat(280)));
  });
});

describe('isLongQuote', () => {
  it('flags only quotes over 400 characters', () => {
    expect(isLongQuote('a'.repeat(400))).toBe(false);
    expect(isLongQuote('a'.repeat(401))).toBe(true);
  });
});
