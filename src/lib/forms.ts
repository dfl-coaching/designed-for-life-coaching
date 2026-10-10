/**
 * Newsletter providers expect different field names and behave differently after a
 * signup. Detecting the provider from the form URL means the coach only ever pastes
 * one URL into the CMS.
 */
export type NewsletterProvider = 'mailerlite' | 'mailchimp' | 'kit';

export type NewsletterFormSpec = {
  provider: NewsletterProvider;
  emailField: string;
  hiddenFields: Readonly<Record<string, string>>;
  /**
   * Mailchimp and Kit redirect to their own thank-you page after a plain form post.
   * MailerLite replies with JSON instead, so the page sends in the background and
   * confirms inline.
   */
  confirmsInline: boolean;
};

const SPECS: Record<NewsletterProvider, Omit<NewsletterFormSpec, 'provider'>> = {
  // Matches MailerLite's standard embedded form HTML.
  mailerlite: { emailField: 'fields[email]', hiddenFields: { 'ml-submit': '1', anticsrf: 'true' }, confirmsInline: true },
  mailchimp: { emailField: 'EMAIL', hiddenFields: {}, confirmsInline: false },
  kit: { emailField: 'email_address', hiddenFields: {}, confirmsInline: false },
};

export function detectNewsletterProvider(formAction: string): NewsletterProvider {
  const host = hostname(formAction);
  if (host.endsWith('mailerlite.com')) return 'mailerlite';
  if (host.endsWith('list-manage.com')) return 'mailchimp';
  return 'kit'; // Kit (ConvertKit) field names also suit most other providers.
}

export function newsletterFormSpec(formAction: string): NewsletterFormSpec {
  const provider = detectNewsletterProvider(formAction);
  return { provider, ...SPECS[provider] };
}

export function isSafeFormAction(formAction: string | undefined): formAction is string {
  if (!formAction) return false;
  try {
    return new URL(formAction).protocol === 'https:';
  } catch {
    return false;
  }
}

export type SubmitResult = 'success' | 'error';

/**
 * Sends a signup without leaving the page. MailerLite's endpoint is not designed to be
 * read from another site, so the request goes out as `no-cors`: the reply stays opaque,
 * but a resolved request means it reached MailerLite. The browser has already checked
 * the email address, and only network failures reject.
 */
export async function submitInBackground(action: string, body: FormData, fetchFn: typeof fetch = fetch): Promise<SubmitResult> {
  try {
    await fetchFn(action, { method: 'POST', body, mode: 'no-cors' });
    return 'success';
  } catch {
    return 'error';
  }
}

export const DEFAULT_NEWSLETTER_SUCCESS = 'Thanks for signing up. Check your inbox to confirm your subscription.';

export const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

function hostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}
