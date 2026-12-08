import { WHATSAPP } from './whatsapp';

/**
 * Business details used for search engines (structured data). Keep them identical to what
 * the site, Google Business Profile, Instagram and any directory listings say: Google
 * trusts a business more when its name, address and phone match everywhere.
 */
export const BUSINESS = {
  name: 'Designed For Life',
  description:
    'Personal trainers in Milton Keynes for adults over 40: strength training, ELDOA spinal decompression and holistic health coaching at KISS Gyms Milton Keynes and online.',
  /** Same number as WhatsApp, in international format. */
  telephone: `+${WHATSAPP.number}`,
  email: 'email@louisdutch.com',
  /** Where sessions take place. */
  location: {
    name: 'KISS Gyms Milton Keynes',
    streetAddress: 'Unit 1, 1 Roebuck Way, Knowlhill',
    addressLocality: 'Milton Keynes',
    postalCode: 'MK5 8HL',
    addressCountry: 'GB',
  },
  areaServed: ['Milton Keynes', 'Shenley Lodge', 'Knowlhill', 'Buckinghamshire'],
  coaches: [
    { name: 'Louis Dutch', jobTitle: 'Personal trainer and ELDOA practitioner' },
    { name: 'Delphine Wolfe', jobTitle: 'Health and fitness coach' },
  ],
  services: ['Personal training for adults over 40', 'ELDOA spinal decompression', 'Holistic health coaching', 'Online coaching'],
  sameAs: ['https://www.instagram.com/dflcoaching/'],
} as const;

/** Opens the gym in Google Maps (no embedded map, so no third-party cookies on the page). */
export const DIRECTIONS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${BUSINESS.location.name}, ${BUSINESS.location.streetAddress}, ${BUSINESS.location.postalCode}`,
)}`;
