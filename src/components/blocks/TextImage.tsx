import { Img, RichText } from '../primitives';
import { Section, headingId } from '../Section';
import type { BlockProps } from './types';
import styles from './TextImage.module.css';

export function TextImage({ blok }: BlockProps<'text_image'>) {
  const hasImage = Boolean(blok.image?.filename);
  const layout = hasImage ? (blok.image_position === 'left' ? styles.imageLeft : styles.imageRight) : '';

  return (
    <Section blok={blok} tone={blok.tone} labelledBy={blok.heading ? headingId(blok) : undefined}>
      <div className={`${styles.grid} ${layout}`}>
        <div className={styles.copy}>
          {blok.heading && (
            <h2 id={headingId(blok)} className="heading-2">
              {blok.heading}
            </h2>
          )}
          <RichText doc={blok.body} />
        </div>
        {hasImage && <Img asset={blok.image} sizes="(min-width: 960px) 45vw, 100vw" className={styles.image} />}
      </div>
    </Section>
  );
}
