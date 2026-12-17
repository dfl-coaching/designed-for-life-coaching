import type { BlockOf } from '@/lib/storyblok/types';
import { Img } from '../primitives';
import styles from './Testimonials.module.css';

/** One testimonial card. Shared by the grid and the moving strip. */
export function TestimonialCard({ item }: { item: BlockOf<'testimonial'> }) {
  return (
    <figure className={styles.figure}>
      <blockquote className={styles.quote}>
        <p>{item.quote}</p>
      </blockquote>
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
