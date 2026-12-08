import { describe, expect, it } from 'vitest';
import { resolveLink } from '@/lib/storyblok/routes';
import { WHATSAPP, isWhatsAppLink, whatsappUrl } from '@/lib/whatsapp';

describe('WhatsApp links', () => {
  it('builds a chat link with the configured number and an encoded message', () => {
    expect(whatsappUrl({ number: '447700900123', message: "Hi, I'd like to chat & book" })).toBe(
      'https://wa.me/447700900123?text=Hi%2C%20I\'d%20like%20to%20chat%20%26%20book',
    );
  });

  it('leaves the message off when it is empty', () => {
    expect(whatsappUrl({ number: '447700900123', message: '  ' })).toBe('https://wa.me/447700900123');
  });

  it('recognises WhatsApp links and nothing else', () => {
    expect(isWhatsAppLink('https://wa.me/')).toBe(true);
    expect(isWhatsAppLink('https://api.whatsapp.com/send?phone=44')).toBe(true);
    expect(isWhatsAppLink('https://www.instagram.com/dflcoaching/')).toBe(false);
    expect(isWhatsAppLink('not a url')).toBe(false);
  });

  it('gives every WhatsApp link in the content the configured number and message', () => {
    const expected = { href: whatsappUrl(WHATSAPP), external: true };
    expect(resolveLink({ linktype: 'url', url: 'https://wa.me/' })).toEqual(expected);
    expect(resolveLink({ linktype: 'url', url: 'https://wa.me/440000000000?text=old', cached_url: '' })).toEqual(expected);
  });

  it('keeps the number in international format, digits only', () => {
    expect(WHATSAPP.number).toMatch(/^[1-9]\d{7,14}$/);
  });
});
