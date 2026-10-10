import { DEFAULT_NEWSLETTER_SUCCESS, isSafeFormAction, newsletterFormSpec } from '@/lib/forms';
import { Section, headingId } from '../Section';
import { NewsletterForm } from './NewsletterForm';
import type { BlockProps } from './types';
import styles from './Panel.module.css';

/** Signup form for MailerLite, Kit or Mailchimp, chosen from the form URL. */
export function NewsletterSignup({ blok }: BlockProps<'newsletter_signup'>) {
  if (!isSafeFormAction(blok.form_action)) return null;

  return (
    <Section blok={blok} tone={blok.tone} width="narrow" labelledBy={headingId(blok)}>
      <div className={styles.panel}>
        <h2 id={headingId(blok)} className="heading-2">
          {blok.heading}
        </h2>
        {blok.text && <p className="lead">{blok.text}</p>}
        <NewsletterForm
          action={blok.form_action}
          spec={newsletterFormSpec(blok.form_action)}
          inputId={`email-${blok._uid}`}
          labelledBy={headingId(blok)}
          buttonLabel={blok.button_label}
          successMessage={blok.success_message || DEFAULT_NEWSLETTER_SUCCESS}
        />
      </div>
    </Section>
  );
}
