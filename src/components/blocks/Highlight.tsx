import { Section } from '../Section';
import type { BlockProps } from './types';
import styles from './Highlight.module.css';

/** One standout statement, e.g. who the coaching is for, with an optional large badge. */
export function Highlight({ blok }: BlockProps<'highlight'>) {
  return (
    <Section blok={blok} tone={blok.tone} spacing="compact">
      <div className={styles.highlight}>
        {blok.badge && (
          <span className={styles.badge} aria-hidden="true">
            {blok.badge}
          </span>
        )}
        <p className={styles.text}>{blok.text}</p>
      </div>
    </Section>
  );
}
