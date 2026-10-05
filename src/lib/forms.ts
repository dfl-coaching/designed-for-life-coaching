/**
 * Newsletter providers expect different field names. Detecting the provider from the
 * form URL means the coach only ever pastes one URL into the CMS.
 */
export function newsletterEmailField(formAction: string): string {
  try {
    const host = new URL(formAction).hostname;
    if (host.endsWith('list-manage.com')) return 'EMAIL'; // Mailchimp
    return 'email_address'; // Kit (ConvertKit) and most others
  } catch {
    return 'email_address';
  }
}

export function isSafeFormAction(formAction: string | undefined): formAction is string {
  if (!formAction) return false;
  try {
    return new URL(formAction).protocol === 'https:';
  } catch {
    return false;
  }
}

export const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
