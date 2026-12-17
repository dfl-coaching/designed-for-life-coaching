'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import type { BlockOf } from '@/lib/storyblok/types';
import { TestimonialCard, cardSizeStyle } from './TestimonialCard';
import styles from './Testimonials.module.css';

type TestimonialCarouselProps = {
  items: readonly BlockOf<'testimonial'>[];
  label: string;
  /** Storyblok click-to-edit attributes per item, computed on the server. */
  editable: readonly Record<string, string | undefined>[];
};

/**
 * A strip of testimonials that glides slowly from left to right.
 *
 * WCAG 2.2.2 (Pause, Stop, Hide): it pauses on hover and keyboard focus, has a visible
 * pause button, and never moves for visitors who prefer reduced motion. It only starts
 * moving once JavaScript is running, so nobody gets motion they can't stop. The second
 * copy of the cards that makes the loop seamless is hidden from assistive technology.
 */
export function TestimonialCarousel({ items, label, editable }: TestimonialCarouselProps) {
  const [enhanced, setEnhanced] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => setEnhanced(true), []);

  return (
    <div
      className={styles.carousel}
      style={{ '--story-count': items.length } as CSSProperties}
      data-enhanced={enhanced || undefined} data-paused={paused || undefined}
    >
      {enhanced && (
        <button type="button" className={styles.pause} onClick={() => setPaused((value) => !value)}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" />}
          </svg>
          {paused ? 'Play' : 'Pause'}
          <span className="visually-hidden"> moving testimonials</span>
        </button>
      )}
      <div className={styles.viewport} tabIndex={0} role="region" aria-label={`${label}: moving strip`}>
        <ul className={styles.track} role="list">
          {items.map((item, index) => (
            <li key={item._uid} {...editable[index]} className={styles.slide} style={cardSizeStyle(item)}>
              <TestimonialCard item={item} />
            </li>
          ))}
          {/* Duplicate set for a seamless loop; shown only while the strip moves. */}
          {items.map((item) => (
            <li key={`${item._uid}-copy`} className={`${styles.slide} ${styles.copy}`} style={cardSizeStyle(item)} aria-hidden="true" inert>
              <TestimonialCard item={item} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
