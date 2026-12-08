import { describe, expect, it } from 'vitest';
import { BUSINESS, DIRECTIONS_URL } from '@/lib/business';
import { articleGraph, businessGraph, toJsonLd } from '@/lib/structured-data';
import { WHATSAPP } from '@/lib/whatsapp';

const SITE = 'https://www.designedforlifecoaching.com';

describe('structured data', () => {
  it('describes a Milton Keynes business at KISS Gyms, with the same phone as WhatsApp', () => {
    const [business] = businessGraph(SITE, `${SITE}/apple-icon.png`)['@graph'] as Record<string, unknown>[];
    expect(business).toMatchObject({
      '@type': ['LocalBusiness', 'HealthAndBeautyBusiness'],
      '@id': `${SITE}/#business`,
      name: 'Designed For Life',
      telephone: `+${WHATSAPP.number}`,
      address: { addressLocality: 'Milton Keynes', postalCode: 'MK5 8HL', streetAddress: expect.stringContaining('KISS Gyms') },
      sameAs: ['https://www.instagram.com/dflcoaching/'],
    });
    expect(BUSINESS.description).toMatch(/Milton Keynes/);
  });

  it('describes a blog post with an ISO date, credited to the business', () => {
    const post = articleGraph(SITE, { url: `${SITE}/blog/a/`, headline: 'Squats', datePublished: '2024-02-04 13:57', image: 'https://a.storyblok.com/x.jpg' });
    expect(post).toMatchObject({ '@type': 'BlogPosting', datePublished: '2024-02-04T13:57:00Z', author: { '@id': `${SITE}/#business` }, image: ['https://a.storyblok.com/x.jpg'] });
  });

  it('cannot be broken out of by content containing a closing script tag', () => {
    const json = toJsonLd(articleGraph(SITE, { url: SITE, headline: 'Evil </script><script>alert(1)</script>' }));
    expect(json).not.toContain('</script>');
    expect(JSON.parse(json).headline).toContain('</script>');
  });

  it('links directions to Google Maps for the gym', () => {
    expect(DIRECTIONS_URL).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=KISS%20Gyms/);
  });
});
