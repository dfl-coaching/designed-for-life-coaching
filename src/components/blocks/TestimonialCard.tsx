import type { CSSProperties } from 'react';
import type { BlockOf } from '@/lib/storyblok/types';
import { isLongQuote, testimonialWidthRem } from '@/lib/testimonial-size';
import { Img } from '../primitives';
import { TestimonialQuote } from './TestimonialQuote';
import styles from './Testimonials.module.css';

type Testimonial = BlockOf<'testimonial'>;

/** Inline style for the list item that holds a card: its width (and share of a row), scaled to the quote. */
export function cardSizeStyle(item: Testimonial): CSSProperties {
  const width = testimonialWidthRem(item.quote ?? '');
  return { '--card-width': `${width}rem`, '--card-grow': width } as CSSProperties;
}

/** One testimonial card. Shared by the grid and the moving strip. */
export function TestimonialCard({ item }: { item: Testimonial }) {
  const quote = item.quote ?? '';
  const long = isLongQuote(quote);
  return (
    <figure className={styles.figure} data-long={long || undefined}>
      <TestimonialQuote quote={quote} long={long} />
      <figcaption className={styles.caption}>
        <Img asset={item.photo} sizes="3rem" className={styles.photo} />
        <span>
          {item.name && <span className={styles.name}>{item.name}</span>}
          {item.detail && <span className={styles.detail}>{item.detail}</span>}
        </span>
      </figcaption>
    </figure>
  );
}
