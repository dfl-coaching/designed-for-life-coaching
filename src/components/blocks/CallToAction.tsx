import { ButtonLink } from '../primitives';
import { Section, headingId } from '../Section';
import type { BlockProps } from './types';
import styles from './Panel.module.css';

export function CallToAction({ blok }: BlockProps<'call_to_action'>) {
  return (
    <Section blok={blok} tone={blok.tone} width="narrow" labelledBy={headingId(blok)}>
      <div className={styles.panel}>
        <h2 id={headingId(blok)} className="heading-2">
          {blok.heading}
        </h2>
        {blok.text && <p className="lead">{blok.text}</p>}
        <div>
          <ButtonLink link={blok.button_link} label={blok.button_label} />
        </div>
      </div>
    </Section>
  );
}
