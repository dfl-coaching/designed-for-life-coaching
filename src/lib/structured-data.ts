import { BUSINESS } from './business';

type Json = Record<string, unknown>;

/** The business, as Google reads it from every page: who, where, what, how to get in touch. */
export function businessGraph(siteUrl: string, logoUrl: string): Json {
  const business = `${siteUrl}/#business`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['LocalBusiness', 'HealthAndBeautyBusiness'],
        '@id': business,
        name: BUSINESS.name,
        description: BUSINESS.description,
        url: `${siteUrl}/`,
        logo: logoUrl,
        image: logoUrl,
        telephone: BUSINESS.telephone,
        email: BUSINESS.email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: `${BUSINESS.location.name}, ${BUSINESS.location.streetAddress}`,
          addressLocality: BUSINESS.location.addressLocality,
          postalCode: BUSINESS.location.postalCode,
          addressCountry: BUSINESS.location.addressCountry,
        },
        areaServed: BUSINESS.areaServed.map((name) => ({ '@type': 'Place', name })),
        employee: BUSINESS.coaches.map((coach) => ({ '@type': 'Person', ...coach })),
        makesOffer: BUSINESS.services.map((name) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })),
        sameAs: BUSINESS.sameAs,
      },
      { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: `${siteUrl}/`, name: BUSINESS.name, publisher: { '@id': business }, inLanguage: 'en-GB' },
    ],
  };
}

type Article = { url: string; headline: string; description?: string; image?: string; datePublished?: string; dateModified?: string };

/** A blog post, credited to the business. */
export function articleGraph(siteUrl: string, article: Article): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: article.url,
    url: article.url,
    headline: article.headline.slice(0, 110),
    ...(article.description && { description: article.description }),
    ...(article.image && { image: [article.image] }),
    ...(article.datePublished && { datePublished: toIsoDate(article.datePublished) }),
    ...(article.dateModified && { dateModified: toIsoDate(article.dateModified) }),
    author: { '@id': `${siteUrl}/#business` },
    publisher: { '@id': `${siteUrl}/#business` },
    inLanguage: 'en-GB',
  };
}

/**
 * JSON for a <script type="application/ld+json">. Content comes from the CMS, so "<" is
 * escaped: a title containing "</script>" can never break out of the tag.
 */
export function toJsonLd(data: Json): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Storyblok dates look like "2024-02-04 13:57"; schema.org wants ISO 8601. */
function toIsoDate(value: string): string {
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value) ? `${value.replace(' ', 'T')}:00Z` : value;
}
