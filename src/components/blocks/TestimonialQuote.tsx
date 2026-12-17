'use client';

import { useState } from 'react';
import styles from './Testimonials.module.css';

type TestimonialQuoteProps = {
  quote: string;
  /** Long quotes are cut to a few lines on phones, with a button to read the rest. */
  long: boolean;
};

export function TestimonialQuote({ quote, long }: TestimonialQuoteProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <blockquote className={styles.quote} data-clamped={(long && !expanded) || undefined}>
        <p>{quote}</p>
      </blockquote>
      {long && (
        <button type="button" className={styles.more} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Show less' : 'Read more'}
          <span className="visually-hidden"> of this testimonial</span>
        </button>
      )}
    </>
  );
}
