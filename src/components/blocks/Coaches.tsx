import { storyblokEditable } from '@storyblok/js';
import type { BlockOf } from '@/lib/storyblok/types';
import { Img, RichText } from '../primitives';
import { Section, headingId } from '../Section';
import { SocialLinks } from './SocialLinks';
import type { BlockProps } from './types';
import styles from './Coaches.module.css';

/** Coach profiles side by side on larger screens, stacked on phones. */
export function Coaches({ blok }: BlockProps<'coaches'>) {
  const coaches = (blok.items ?? []).filter((item): item is BlockOf<'coach'> => item.component === 'coach');

  return (
    <Section blok={blok} tone={blok.tone} labelledBy={blok.heading ? headingId(blok) : undefined}>
      {blok.heading && (
        <h2 id={headingId(blok)} className={`heading-2 ${styles.heading}`}>
          {blok.heading}
        </h2>
      )}
      <ul className={styles.grid} role="list">
        {coaches.map((coach) => (
          <li key={coach._uid} {...storyblokEditable(coach)} className={styles.coach}>
            <Img asset={coach.photo} sizes="(min-width: 820px) 45vw, 100vw" className={styles.photo} />
            <h3 className={styles.name}>{coach.name}</h3>
            {coach.role && <p className={styles.role}>{coach.role}</p>}
            <RichText doc={coach.bio} className={`prose ${styles.bio}`} />
            <SocialLinks links={coach.social} owner={coach.name} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
