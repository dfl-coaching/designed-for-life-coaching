/**
 * WhatsApp settings for every "Connect on WhatsApp" link on the site.
 *
 * Change the number or the pre-filled message here; the menu button, hero buttons and
 * call-to-action blocks all pick it up on the next build. In Storyblok those links just
 * point at https://wa.me/ and this file fills in the rest.
 */
export const WHATSAPP = {
  /** International format, digits only: country code (44 for the UK) without the leading 0. */
  number: '447795348663',
  /** Text that appears in the visitor's message box, ready to send. Plain text, no encoding needed. */
    message:
    "Hi Louis, I found you through your website and I'm interested in coaching. Could you tell me a bit more about how it works and what the next steps are?",
} as const;

/** Builds the wa.me link that opens a chat with the coaches, message pre-filled. */
export function whatsappUrl({ number, message }: { number: string; message: string } = WHATSAPP): string {
  const text = message.trim();
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/** True for any WhatsApp chat link (wa.me or api.whatsapp.com), whatever number or text it carries. */
export function isWhatsAppLink(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname === 'wa.me' || hostname === 'api.whatsapp.com';
  } catch {
    return false;
  }
}
