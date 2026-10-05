import { storyblokEditable } from '@storyblok/js';
import type { ReactNode } from 'react';
import type { BlokBase } from '@/lib/storyblok/types';
import styles from './Section.module.css';

type Tone = 'light' | 'tinted' | 'dark';

type SectionProps = {
  blok: BlokBase;
  tone?: Tone;
  /** Narrow sections keep prose at a readable line length. */
  width?: 'wide' | 'narrow';
  labelledBy?: string;
  children: ReactNode;
};

/** Shared wrapper for every page section: background tone, spacing, container and click-to-edit. */
export function Section({ blok, tone = 'light', width = 'wide', labelledBy, children }: SectionProps) {
  return (
    <section {...storyblokEditable(blok)} className={`${styles.section} ${styles[tone]}`} aria-labelledby={labelledBy}>
      <div className={width === 'narrow' ? styles.narrow : styles.wide}>{children}</div>
    </section>
  );
}

export function headingId(blok: BlokBase): string {
  return `heading-${blok._uid}`;
}
