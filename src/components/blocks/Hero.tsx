import { storyblokEditable } from '@storyblok/js';
import { ButtonLink, Img } from '../primitives';
import type { BlockProps } from './types';
import styles from './Hero.module.css';

export function Hero({ blok }: BlockProps<'hero'>) {
  const hasImage = Boolean(blok.image?.filename);

  return (
    <section {...storyblokEditable(blok)} className={`${styles.hero} ${hasImage ? styles.withImage : ''}`}>
      <div className={styles.copy}>
        <h1 className={styles.headline}>{blok.headline}</h1>
        {blok.intro &&
          (blok.badge ? (
            <div className={styles.focus}>
              {/* The badge repeats the intro ("adults over 40"), so screen readers skip it. */}
              <span className={styles.badge} aria-hidden="true">
                {blok.badge}
              </span>
              <p className={styles.focusText}>{blok.intro}</p>
            </div>
          ) : (
            <p className={styles.intro}>{blok.intro}</p>
          ))}
        <div className={styles.actions}>
          <ButtonLink link={blok.primary_link} label={blok.primary_label} />
          <ButtonLink link={blok.secondary_link} label={blok.secondary_label} variant="secondary" />
        </div>
      </div>
      {hasImage && (
        <div className={styles.media}>
          <Img asset={blok.image} sizes="(min-width: 960px) 45vw, 100vw" className={styles.image} priority />
        </div>
      )}
    </section>
  );
}
