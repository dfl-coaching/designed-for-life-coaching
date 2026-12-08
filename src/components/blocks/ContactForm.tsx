import { WEB3FORMS_ENDPOINT } from '@/lib/forms';
import { Section, headingId } from '../Section';
import type { BlockProps } from './types';
import styles from './Panel.module.css';

/**
 * Sends enquiries to the coach's inbox through Web3Forms (free tier), then redirects
 * to the "thank-you" page. Plain HTML form: no backend and no JavaScript needed.
 */
export function ContactForm({ blok, ctx }: BlockProps<'contact_form'>) {
  if (!ctx.contactFormKey) return null;
  const id = (field: string) => `${field}-${blok._uid}`;

  return (
    <Section blok={blok} tone={blok.tone} width="narrow" labelledBy={headingId(blok)}>
      <div className={styles.panel}>
        <h2 id={headingId(blok)} className="heading-2">
          {blok.heading}
        </h2>
        {blok.text && <p className="lead">{blok.text}</p>}

        <form action={WEB3FORMS_ENDPOINT} method="post" className={styles.form} aria-labelledby={headingId(blok)} aria-describedby={id('hint')}>
          <p id={id('hint')} className={styles.hint}>
            All fields are required.
          </p>
          <input type="hidden" name="access_key" value={ctx.contactFormKey} />
          <input type="hidden" name="subject" value="New enquiry from the website" />
          <input type="hidden" name="redirect" value={`${ctx.siteUrl}/thank-you/`} />
          {/* Spam trap: hidden from people, filled in by bots. */}
          <input type="checkbox" name="botcheck" className="visually-hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />

          <div className={styles.field}>
            <label htmlFor={id('name')} className={styles.label}>
              Name
            </label>
            <input id={id('name')} name="name" type="text" autoComplete="name" required className={styles.input} />
          </div>
          <div className={styles.field}>
            <label htmlFor={id('email')} className={styles.label}>
              Email address
            </label>
            <input id={id('email')} name="email" type="email" autoComplete="email" required className={styles.input} />
          </div>
          <div className={styles.field}>
            <label htmlFor={id('message')} className={styles.label}>
              How can we help?
            </label>
            <textarea id={id('message')} name="message" rows={5} required className={styles.input} />
          </div>
          <div>
            <button type="submit" className="button button-primary">
              {blok.button_label}
            </button>
          </div>
        </form>
      </div>
    </Section>
  );
}
