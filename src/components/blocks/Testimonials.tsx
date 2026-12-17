import { storyblokEditable } from '@storyblok/js';
import type { BlockOf } from '@/lib/storyblok/types';
import { Section, headingId } from '../Section';
import { TestimonialCard, cardSizeStyle } from './TestimonialCard';
import { TestimonialCarousel } from './TestimonialCarousel';
import type { BlockProps } from './types';
import styles from './Testimonials.module.css';

/**
 * Testimonials as a grid of cards, or as a strip that glides slowly sideways.
 * On small screens the grid becomes a swipeable row.
 */
export function Testimonials({ blok }: BlockProps<'testimonials'>) {
  const items = (blok.items ?? []).filter((item): item is BlockOf<'testimonial'> => item.component === 'testimonial');
  if (items.length === 0) return null;
  const label = blok.heading || 'Testimonials';

  return (
    <Section blok={blok} tone={blok.tone ?? 'tinted'} labelledBy={blok.heading ? headingId(blok) : undefined}>
      {blok.heading && (
        <h2 id={headingId(blok)} className={`heading-2 ${styles.heading}`}>
          {blok.heading}
        </h2>
      )}
      {blok.layout === 'carousel' ? (
        <TestimonialCarousel items={items} label={label} editable={items.map((item) => storyblokEditable(item))} />
      ) : (
        <ul className={styles.strip} role="list" tabIndex={0} aria-label={label}>
          {items.map((item) => (
            <li key={item._uid} {...storyblokEditable(item)} className={styles.item} style={cardSizeStyle(item)}>
              <TestimonialCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
