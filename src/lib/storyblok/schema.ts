/**
 * Single source of truth for the Storyblok block library.
 *
 * - `scripts/push-schema.ts` pushes these definitions to the space.
 * - `types.ts` derives the TypeScript types for every block from them.
 *
 * Change a block here, run `npm run schema:push`, and the CMS and the code stay in sync.
 * Keep this file dependency-free so the push script can import it directly.
 */

type BaseField = {
  /** Shown to the coach under the field in the editor. */
  description?: string;
  required?: boolean;
};

export type FieldDef =
  | (BaseField & { type: 'text' | 'textarea'; maxLength?: number })
  | (BaseField & { type: 'richtext' | 'asset' | 'multilink' | 'boolean' | 'datetime' })
  | (BaseField & {
      type: 'option';
      options: readonly { name: string; value: string }[];
      defaultValue: string;
    })
  // `allow` is checked against real block names in tests/unit/schema.test.ts
  // (typing it as BlockName here would make `blocks` reference itself).
  | (BaseField & { type: 'bloks'; allow: readonly string[]; max?: number });

export type BlockDef = {
  displayName: string;
  /** Content types are whole pages; nestable blocks live inside them. */
  kind: 'contentType' | 'nestable';
  /** Field shown as the block's title in the editor's block list. */
  previewField?: string;
  fields: Record<string, FieldDef>;
};

const tone = {
  type: 'option',
  description: 'Background colour of this section.',
  options: [
    { name: 'Light', value: 'light' },
    { name: 'Tinted', value: 'tinted' },
    { name: 'Dark', value: 'dark' },
  ],
  defaultValue: 'light',
} as const satisfies FieldDef;

const SECTION_BLOCKS = [
  'hero',
  'text_image',
  'services',
  'testimonials',
  'call_to_action',
  'newsletter_signup',
  'contact_form',
  'rich_text',
  'latest_posts',
  'coaches',
  'values',
  'cta_newsletter',
  'highlight',
  'training_videos',
] as const;

/** Icons available on value cards. Drawn in src/components/blocks/ValueIcon.tsx. */
export const VALUE_ICONS = [
  { name: 'Leaf (natural)', value: 'leaf' },
  { name: 'Apple (food)', value: 'apple' },
  { name: 'Kettlebell (strength)', value: 'kettlebell' },
  { name: 'Breath (calm)', value: 'breath' },
  { name: 'Globe (planet)', value: 'globe' },
  { name: 'Sunrise (potential)', value: 'sunrise' },
  { name: 'Heart (wellbeing)', value: 'heart' },
  { name: 'Moon (sleep)', value: 'moon' },
  { name: 'Spine (ELDOA, posture)', value: 'spine' },
] as const;

export const blocks = {
  // Content types ----------------------------------------------------------
  page: {
    displayName: 'Page',
    kind: 'contentType',
    fields: {
      body: { type: 'bloks', allow: SECTION_BLOCKS, description: 'Sections, top to bottom.' },
      hide_title: {
        type: 'boolean',
        description: 'Hide the page name when the page has no hero, e.g. the Blog. It stays available to screen readers and search engines.',
      },
      seo_title: { type: 'text', maxLength: 60, description: 'Title shown in Google. Leave empty to use the page name.' },
      seo_description: { type: 'textarea', maxLength: 160, description: 'One or two sentences shown under the title in Google.' },
    },
  },
  post: {
    displayName: 'Blog post',
    kind: 'contentType',
    previewField: 'title',
    fields: {
      title: { type: 'text', required: true },
      excerpt: { type: 'textarea', maxLength: 200, description: 'Short summary shown on blog listings.' },
      cover_image: { type: 'asset' },
      published_on: { type: 'datetime', required: true },
      body: { type: 'richtext', required: true },
      seo_description: { type: 'textarea', maxLength: 160 },
    },
  },
  video: {
    displayName: 'Training video',
    kind: 'contentType',
    previewField: 'title',
    fields: {
      title: { type: 'text', required: true, maxLength: 70, description: 'Short and clear, e.g. "Farmer\'s walk: grip and posture".' },
      summary: { type: 'textarea', maxLength: 160, description: 'One sentence under the video: what it shows or who it helps.' },
      video_file: {
        type: 'asset',
        description: 'Upload an MP4 here, OR paste an Instagram link below (not both). Keep clips short and compressed, ideally under a minute.',
      },
      instagram_url: {
        type: 'text',
        description: 'Link to an Instagram reel or post, e.g. https://www.instagram.com/reel/ABC123/. It only loads when a visitor presses play.',
      },
      poster: { type: 'asset', description: 'Cover image shown before the video plays. Add a short description in its alt text.' },
      captions: {
        type: 'asset',
        description: 'Subtitles file (.vtt) for an uploaded video with speech. Needed for deaf and hard-of-hearing visitors (WCAG 1.2.2).',
      },
    },
  },
  site_config: {
    displayName: 'Site settings',
    kind: 'contentType',
    fields: {
      site_name: { type: 'text', required: true },
      tagline: { type: 'text', maxLength: 50, description: 'Short line under the site name in the header, e.g. "Health and Exercise Coaching for 40+".' },
      navigation: { type: 'bloks', allow: ['nav_link'], description: 'Links in the top menu.' },
      footer_text: { type: 'textarea' },
      footer_links: { type: 'bloks', allow: ['nav_link'], description: 'Social media and other footer links.' },
    },
  },

  // Sections -----------------------------------------------------------------
  hero: {
    displayName: 'Hero (page opener)',
    kind: 'nestable',
    previewField: 'headline',
    fields: {
      headline: { type: 'text', required: true, maxLength: 80 },
      badge: { type: 'text', maxLength: 6, description: 'Optional big marker shown beside the intro, e.g. "40+". Highlights who the coaching is for.' },
      intro: { type: 'textarea', maxLength: 300 },
      image: { type: 'asset' },
      primary_label: { type: 'text', description: 'Main button text, e.g. "Book a free call".' },
      primary_link: { type: 'multilink' },
      secondary_label: { type: 'text' },
      secondary_link: { type: 'multilink' },
    },
  },
  text_image: {
    displayName: 'Text with image',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text' },
      body: { type: 'richtext' },
      image: { type: 'asset' },
      image_position: {
        type: 'option',
        options: [
          { name: 'Image on the right', value: 'right' },
          { name: 'Image on the left', value: 'left' },
        ],
        defaultValue: 'right',
      },
      tone,
    },
  },
  services: {
    displayName: 'Services list',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text' },
      intro: { type: 'textarea' },
      items: { type: 'bloks', allow: ['service'] },
      tone,
    },
  },
  service: {
    displayName: 'Service',
    kind: 'nestable',
    previewField: 'title',
    fields: {
      title: { type: 'text', required: true },
      summary: { type: 'textarea', required: true },
      image: { type: 'asset' },
      link_label: { type: 'text' },
      link: { type: 'multilink' },
    },
  },
  testimonials: {
    displayName: 'Testimonials',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text' },
      items: { type: 'bloks', allow: ['testimonial'] },
      layout: {
        type: 'option',
        description: 'Moving strip glides slowly sideways and pauses on hover; visitors can pause it, and it stays still for anyone who prefers reduced motion.',
        options: [
          { name: 'Cards in a grid', value: 'grid' },
          { name: 'Moving strip', value: 'carousel' },
        ],
        defaultValue: 'grid',
      },
      tone,
    },
  },
  testimonial: {
    displayName: 'Testimonial',
    kind: 'nestable',
    previewField: 'name',
    fields: {
      quote: { type: 'textarea', required: true },
      name: { type: 'text', description: 'Client name or first name. Leave empty if the client prefers not to be named.' },
      detail: { type: 'text', description: 'e.g. "Strength programme, 6 months".' },
      photo: { type: 'asset' },
    },
  },
  call_to_action: {
    displayName: 'Call to action',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text', required: true },
      text: { type: 'textarea' },
      button_label: { type: 'text', required: true },
      button_link: { type: 'multilink', required: true },
      tone,
    },
  },
  newsletter_signup: {
    displayName: 'Newsletter signup',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text', required: true },
      text: { type: 'textarea' },
      button_label: { type: 'text', required: true },
      form_action: {
        type: 'text',
        required: true,
        description: 'Form URL from MailerLite (or Kit or Mailchimp). Set up once; you should not need to change it.',
      },
      success_message: {
        type: 'text',
        maxLength: 160,
        description: 'Shown after someone signs up with MailerLite. Leave empty for the default thank-you message.',
      },
      tone,
    },
  },
  contact_form: {
    displayName: 'Contact form',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text', required: true },
      text: { type: 'textarea' },
      button_label: { type: 'text', required: true },
      tone,
    },
  },
  cta_newsletter: {
    displayName: 'Call to action + newsletter (side by side)',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text', required: true },
      text: { type: 'textarea' },
      button_label: { type: 'text', required: true },
      button_link: { type: 'multilink', required: true },
      newsletter_heading: { type: 'text', required: true },
      newsletter_text: { type: 'textarea' },
      newsletter_button_label: { type: 'text', required: true },
      form_action: {
        type: 'text',
        required: true,
        description: 'Form URL from MailerLite (or Kit or Mailchimp). Set up once; you should not need to change it.',
      },
      success_message: { type: 'text', maxLength: 160 },
      tone,
    },
  },
  highlight: {
    displayName: 'Highlight statement',
    kind: 'nestable',
    previewField: 'text',
    fields: {
      badge: { type: 'text', maxLength: 6, description: 'A short, bold marker shown large beside the statement, e.g. "40+".' },
      text: { type: 'textarea', required: true, maxLength: 220, description: 'One sentence that says who you help and how.' },
      tone,
    },
  },
  training_videos: {
    displayName: 'Training videos',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text' },
      intro: { type: 'textarea' },
      count: {
        type: 'option',
        description: 'Videos are listed newest first. Add new ones in the Videos folder.',
        options: [
          { name: '3 videos', value: '3' },
          { name: '6 videos', value: '6' },
          { name: 'All videos', value: 'all' },
        ],
        defaultValue: 'all',
      },
      link_label: { type: 'text', description: 'Optional button under the videos, e.g. "See all training videos".' },
      link: { type: 'multilink' },
      tone,
    },
  },
  rich_text: {
    displayName: 'Text',
    kind: 'nestable',
    fields: {
      body: { type: 'richtext', required: true },
      tone,
    },
  },
  latest_posts: {
    displayName: 'Latest blog posts',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text' },
      count: {
        type: 'option',
        options: [
          { name: '3 posts', value: '3' },
          { name: '6 posts', value: '6' },
          { name: 'All posts', value: 'all' },
        ],
        defaultValue: '3',
      },
      tone,
    },
  },
  coaches: {
    displayName: 'Coaches (side by side)',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text' },
      items: { type: 'bloks', allow: ['coach'], description: 'Shown side by side on larger screens.' },
      tone,
    },
  },
  coach: {
    displayName: 'Coach',
    kind: 'nestable',
    previewField: 'name',
    fields: {
      name: { type: 'text', required: true },
      role: { type: 'text', description: 'One short line under the name.' },
      photo: { type: 'asset' },
      bio: { type: 'richtext', required: true, description: 'Keep it short: three short paragraphs at most.' },
      social: { type: 'bloks', allow: ['nav_link'], description: 'Instagram profiles. Label is the handle, e.g. @dflcoaching. Set the link to open in a new tab.' },
    },
  },
  values: {
    displayName: 'Flip cards (values, services)',
    kind: 'nestable',
    previewField: 'heading',
    fields: {
      heading: { type: 'text' },
      intro: { type: 'textarea' },
      items: { type: 'bloks', allow: ['value'] },
      anchor: { type: 'text', description: 'Optional link name, e.g. "values" lets other pages link to /about/#values.' },
      tone,
    },
  },
  value: {
    displayName: 'Flip card',
    kind: 'nestable',
    previewField: 'title',
    fields: {
      title: { type: 'text', required: true, maxLength: 40, description: 'Shown on the front of the card.' },
      image: { type: 'asset', description: 'Optional photo on the front of the card.' },
      icon: { type: 'option', options: VALUE_ICONS, defaultValue: 'leaf' },
      description: { type: 'textarea', required: true, maxLength: 160, description: 'Revealed when the card is flipped. One or two sentences.' },
    },
  },
  nav_link: {
    displayName: 'Link',
    kind: 'nestable',
    previewField: 'label',
    fields: {
      label: { type: 'text', required: true },
      link: { type: 'multilink', required: true },
      style: {
        type: 'option',
        description: 'Button makes this link stand out, e.g. "Book a free call". Use it for one link at most.',
        options: [
          { name: 'Plain link', value: 'link' },
          { name: 'Button', value: 'button' },
        ],
        defaultValue: 'link',
      },
    },
  },
} as const satisfies Record<string, BlockDef>;

export type BlockName = keyof typeof blocks;
export const SECTION_BLOCK_NAMES: readonly BlockName[] = SECTION_BLOCKS;
