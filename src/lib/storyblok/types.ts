import type { StoryblokRichTextNode } from '@storyblok/richtext';
import type { BlockName, FieldDef, blocks } from './schema';

export type RichTextDoc = StoryblokRichTextNode;

export type Asset = {
  id: number | null;
  filename: string;
  alt?: string | null;
  title?: string | null;
  focus?: string | null;
};

export type MultiLink = {
  linktype: 'story' | 'url' | 'email' | 'asset';
  cached_url?: string;
  url?: string;
  email?: string;
  anchor?: string;
  target?: '_self' | '_blank';
};

/** Fields every block carries regardless of its schema. */
export type BlokBase<N extends string = string> = {
  _uid: string;
  component: N;
  /** Present on draft content only; drives click-to-edit in the visual editor. */
  _editable?: string;
};

type FieldValue<F extends FieldDef> = F extends { type: 'text' | 'textarea' | 'datetime' }
  ? string
  : F extends { type: 'richtext' }
    ? RichTextDoc
    : F extends { type: 'asset' }
      ? Asset
      : F extends { type: 'multilink' }
        ? MultiLink
        : F extends { type: 'boolean' }
          ? boolean
          : F extends { type: 'option'; options: readonly { value: infer V }[] }
            ? V
            : F extends { type: 'bloks' }
              ? Blok[]
              : never;

type Fields<D extends Record<string, FieldDef>> = {
  [K in keyof D as D[K] extends { required: true } ? K : never]: FieldValue<D[K]>;
} & {
  [K in keyof D as D[K] extends { required: true } ? never : K]?: FieldValue<D[K]>;
};

type Schema = typeof blocks;

/** Typed content of a block, derived from its schema definition. */
export type BlockOf<N extends BlockName> = BlokBase<N> & Fields<Schema[N]['fields']>;

export type Blok = { [N in BlockName]: BlockOf<N> }[BlockName];

export type Story<C extends Blok = Blok> = {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  full_slug: string;
  first_published_at: string | null;
  published_at: string | null;
  content: C;
};

export type PageStory = Story<BlockOf<'page'>>;
export type PostStory = Story<BlockOf<'post'>>;
export type SiteConfigStory = Story<BlockOf<'site_config'>>;
export type VideoStory = Story<BlockOf<'video'>>;

export type PostSummary = {
  title: string;
  excerpt?: string;
  href: string;
  publishedOn: string;
  coverImage?: Asset;
};

/** Where a video plays from. A video with neither file nor link shows as "coming soon". */
export type VideoSource =
  | { kind: 'file'; src: string; captions?: string }
  | { kind: 'instagram'; embedUrl: string; pageUrl: string }
  | { kind: 'none' };

export type VideoSummary = {
  id: string;
  title: string;
  summary?: string;
  poster?: Asset;
  source: VideoSource;
  publishedOn: string;
};

/** Data fetched once per page and shared with blocks that need more than their own fields. */
export type RenderContext = {
  posts: readonly PostSummary[];
  videos: readonly VideoSummary[];
  contactFormKey?: string;
  siteUrl: string;
};
