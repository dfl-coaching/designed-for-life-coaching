/** Narrowest and widest a testimonial card gets, in rem. */
const MIN_WIDTH_REM = 18;
const MAX_WIDTH_REM = 40;

/** Quotes longer than this use a slightly smaller type size so their card stays short. */
const LONG_QUOTE_CHARS = 400;

/**
 * Width for a testimonial card, scaled to its quote so every card ends up roughly the same,
 * modest height: a card's text area grows with the square of its width, so the width follows
 * the square root of the quote length.
 */
export function testimonialWidthRem(quote: string): number {
  const ideal = 1.75 * Math.sqrt(quote.trim().length);
  return Math.round(Math.min(MAX_WIDTH_REM, Math.max(MIN_WIDTH_REM, ideal)) * 10) / 10;
}

export function isLongQuote(quote: string): boolean {
  return quote.trim().length > LONG_QUOTE_CHARS;
}
