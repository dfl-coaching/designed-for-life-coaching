import { isSafeFormAction, newsletterEmailField } from '@/lib/forms';
import { Section, headingId } from '../Section';
import type { BlockProps } from './types';
import styles from './Panel.module.css';

/** Posts straight to Kit or Mailchimp. Plain HTML, so it works without JavaScript. */
export function NewsletterSignup({ blok }: BlockProps<'newsletter_signup'>) {
  if (!isSafeFormAction(blok.form_action)) return null;
  const inputId = `email-${blok._uid}`;

  return (
    <Section blok={blok} tone={blok.tone} width="narrow" labelledBy={headingId(blok)}>
      <div className={styles.panel}>
        <h2 id={headingId(blok)} className="heading-2">
          {blok.heading}
        </h2>
        {blok.text && <p className="lead">{blok.text}</p>}
        <form action={blok.form_action} method="post" className={styles.inlineForm}>
          <label htmlFor={inputId} className={styles.label}>
            Email address
          </label>
          <div className={styles.inlineRow}>
            <input
              id={inputId}
              name={newsletterEmailField(blok.form_action)}
              type="email"
              autoComplete="email"
              required
              className={styles.input}
            />
            <button type="submit" className="button button-primary">
              {blok.button_label}
            </button>
          </div>
        </form>
      </div>
    </Section>
  );
}
