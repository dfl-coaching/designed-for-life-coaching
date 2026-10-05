import { storyblokEditable } from '@storyblok/js';
import type { BlockOf } from '@/lib/storyblok/types';
import { Img } from '../primitives';
import { Section, headingId } from '../Section';
import type { BlockProps } from './types';
import styles from './Testimonials.module.css';

/**
 * A horizontal scroll-snap strip on small screens and a grid on large ones.
 * No carousel JavaScript: it works with touch, trackpad and keyboard out of the box.
 */
export function Testimonials({ blok }: BlockProps<'testimonials'>) {
  const items = (blok.items ?? []).filter((item): item is BlockOf<'testimonial'> => item.component === 'testimonial');
  if (items.length === 0) return null;

  return (
    <Section blok={blok} tone={blok.tone ?? 'tinted'} labelledBy={blok.heading ? headingId(blok) : undefined}>
      {blok.heading && (
        <h2 id={headingId(blok)} className={`heading-2 ${styles.heading}`}>
          {blok.heading}
        </h2>
      )}
      <ul className={styles.strip} role="list" tabIndex={0} aria-label={blok.heading || 'Testimonials'}>
        {items.map((item) => (
          <li key={item._uid} {...storyblokEditable(item)} className={styles.item}>
            <figure className={styles.figure}>
              <blockquote className={styles.quote}>
                <p>{item.quote}</p>
              </blockquote>
              <figcaption className={styles.caption}>
                <Img asset={item.photo} sizes="3rem" className={styles.photo} />
                <span>
                  <span className={styles.name}>{item.name}</span>
                  {item.detail && <span className={styles.detail}>{item.detail}</span>}
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
