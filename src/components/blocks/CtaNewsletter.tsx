import { DEFAULT_NEWSLETTER_SUCCESS, isSafeFormAction, newsletterFormSpec } from '@/lib/forms';
import { ButtonLink } from '../primitives';
import { Section, headingId } from '../Section';
import { NewsletterForm } from './NewsletterForm';
import type { BlockProps } from './types';
import styles from './CtaNewsletter.module.css';

/** A call to action and the newsletter signup side by side, stacked on phones. */
export function CtaNewsletter({ blok }: BlockProps<'cta_newsletter'>) {
  const newsletterId = `${headingId(blok)}-newsletter`;

  return (
    <Section blok={blok} tone={blok.tone} labelledBy={headingId(blok)}>
      <div className={styles.split}>
        <div className={styles.column}>
          <h2 id={headingId(blok)} className="heading-2">
            {blok.heading}
          </h2>
          {blok.text && <p className="lead">{blok.text}</p>}
          <div>
            <ButtonLink link={blok.button_link} label={blok.button_label} />
          </div>
        </div>

        {isSafeFormAction(blok.form_action) && (
          <div className={`${styles.column} ${styles.newsletter}`}>
            <h2 id={newsletterId} className="heading-3">
              {blok.newsletter_heading}
            </h2>
            {blok.newsletter_text && <p className={styles.muted}>{blok.newsletter_text}</p>}
            <NewsletterForm
              action={blok.form_action}
              spec={newsletterFormSpec(blok.form_action)}
              inputId={`email-${blok._uid}`}
              labelledBy={newsletterId}
              buttonLabel={blok.newsletter_button_label}
              successMessage={blok.success_message || DEFAULT_NEWSLETTER_SUCCESS}
            />
          </div>
        )}
      </div>
    </Section>
  );
}
