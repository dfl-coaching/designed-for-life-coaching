'use client';

import { useId, useState } from 'react';
import type { BlockOf } from '@/lib/storyblok/types';
import { Img } from '../primitives';
import { ValueIcon } from './ValueIcon';
import styles from './Values.module.css';

type ValueCardProps = {
  value: BlockOf<'value'>;
  /** Storyblok click-to-edit attributes, computed on the server. */
  editable?: Record<string, string | undefined>;
};

/**
 * A card that flips to reveal its value's description.
 *
 * Accessibility: the title is a disclosure button (aria-expanded) inside the card's
 * heading, stretched over the whole card so a tap anywhere flips it. The visual faces
 * are hidden from assistive technology; the description is announced from a separate
 * element that is only exposed while the card is flipped. Reduced motion swaps the
 * flip for a cross-fade.
 */
export function ValueCard({ value, editable }: ValueCardProps) {
  const [flipped, setFlipped] = useState(false);
  const descriptionId = useId();

  return (
    <li {...editable} className={styles.card} data-flipped={flipped || undefined}>
      <h3 className={styles.title}>
        <button type="button" className={styles.toggle} aria-expanded={flipped} aria-controls={descriptionId} onClick={() => setFlipped((open) => !open)}>
          <span className="visually-hidden">{value.title}</span>
        </button>
      </h3>

      <div className={styles.inner} aria-hidden="true">
        <div className={`${styles.face} ${styles.front}`} data-has-image={value.image?.filename ? true : undefined}>
          <Img asset={value.image} sizes="(min-width: 900px) 30vw, (min-width: 560px) 45vw, 100vw" className={styles.photo} />
          <div className={styles.frontBody}>
            <ValueIcon name={value.icon} className={styles.icon} />
            <span className={styles.frontTitle}>{value.title}</span>
            <span className={styles.hint}>Tap to reveal</span>
          </div>
        </div>
        <div className={`${styles.face} ${styles.back}`}>
          <span className={styles.backTitle}>{value.title}</span>
          <span className={styles.description}>{value.description}</span>
        </div>
      </div>

      <p id={descriptionId} className="visually-hidden" hidden={!flipped}>
        {value.description}
      </p>
    </li>
  );
}
