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
] as const;

export const blocks = {
  // Content types ----------------------------------------------------------
  page: {
    displayName: 'Page',
    kind: 'contentType',
    fields: {
      body: { type: 'bloks', allow: SECTION_BLOCKS, description: 'Sections, top to bottom.' },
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
  site_config: {
    displayName: 'Site settings',
    kind: 'contentType',
    fields: {
      site_name: { type: 'text', required: true },
      logo: { type: 'asset' },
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
      tone,
    },
  },
  testimonial: {
    displayName: 'Testimonial',
    kind: 'nestable',
    previewField: 'name',
    fields: {
      quote: { type: 'textarea', required: true },
      name: { type: 'text', required: true },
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
  nav_link: {
    displayName: 'Link',
    kind: 'nestable',
    previewField: 'label',
    fields: {
      label: { type: 'text', required: true },
      link: { type: 'multilink', required: true },
    },
  },
} as const satisfies Record<string, BlockDef>;

export type BlockName = keyof typeof blocks;
export const SECTION_BLOCK_NAMES: readonly BlockName[] = SECTION_BLOCKS;
