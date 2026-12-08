import { storyblokEditable } from '@storyblok/js';
import type { BlockOf } from '@/lib/storyblok/types';
import { Section, headingId } from '../Section';
import type { BlockProps } from './types';
import { ValueCard } from './ValueCard';
import styles from './Values.module.css';

/** Flip cards: an icon and title on the front, the detail on the back. Used for values and services. */
export function Values({ blok }: BlockProps<'values'>) {
  const values = (blok.items ?? []).filter((item): item is BlockOf<'value'> => item.component === 'value');

  return (
    <Section blok={blok} tone={blok.tone} labelledBy={blok.heading ? headingId(blok) : undefined} id={blok.anchor || undefined}>
      {(blok.heading || blok.intro) && (
        <header className={styles.header}>
          {blok.heading && (
            <h2 id={headingId(blok)} className="heading-2">
              {blok.heading}
            </h2>
          )}
          {blok.intro && <p className="lead">{blok.intro}</p>}
        </header>
      )}
      <ul className={styles.grid} role="list">
        {values.map((value) => (
          <ValueCard key={value._uid} value={value} editable={storyblokEditable(value)} />
        ))}
      </ul>
    </Section>
  );
}
