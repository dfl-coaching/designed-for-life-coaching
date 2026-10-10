'use client';

import { useState, type FormEvent } from 'react';
import { submitInBackground, type NewsletterFormSpec } from '@/lib/forms';
import styles from './Panel.module.css';

type Status = 'idle' | 'sending' | 'success' | 'error';

type NewsletterFormProps = {
  action: string;
  spec: NewsletterFormSpec;
  inputId: string;
  labelledBy: string;
  buttonLabel: string;
  successMessage: string;
};

/**
 * A plain HTML form that works without JavaScript. For providers that confirm inline
 * (MailerLite), JavaScript sends it in the background and shows the result in place.
 * Without JavaScript the reply opens in a new tab, so the visitor keeps the page.
 */
export function NewsletterForm({ action, spec, inputId, labelledBy, buttonLabel, successMessage }: NewsletterFormProps) {
  const [status, setStatus] = useState<Status>('idle');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!spec.confirmsInline) return; // Let the browser post and follow the provider's redirect.
    event.preventDefault();
    setStatus('sending');
    setStatus(await submitInBackground(action, new FormData(event.currentTarget)));
  }

  return (
    <div className={styles.inlineForm}>
      {status !== 'success' && (
        <form
          action={action}
          method="post"
          target={spec.confirmsInline ? '_blank' : undefined}
          aria-labelledby={labelledBy}
          onSubmit={handleSubmit}
          className={styles.inlineForm}
        >
          {Object.entries(spec.hiddenFields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <label htmlFor={inputId} className={styles.label}>
            Email address
          </label>
          <div className={styles.inlineRow}>
            <input id={inputId} name={spec.emailField} type="email" autoComplete="email" required className={styles.input} />
            <button type="submit" className="button button-primary" disabled={status === 'sending'}>
              {status === 'sending' ? 'Signing you up…' : buttonLabel}
            </button>
          </div>
        </form>
      )}
      {/* Always rendered so screen readers announce the change. */}
      <p role="status" className={status === 'error' ? styles.error : styles.success}>
        {status === 'success' && successMessage}
        {status === 'error' && 'Your signup didn’t go through. Check your connection and try again.'}
      </p>
    </div>
  );
}
