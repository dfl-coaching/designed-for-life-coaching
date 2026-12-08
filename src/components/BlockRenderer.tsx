import type { BlockName } from '@/lib/storyblok/schema';
import type { Blok, RenderContext } from '@/lib/storyblok/types';
import { RichText } from './primitives';
import { Section } from './Section';
import { CallToAction } from './blocks/CallToAction';
import { Coaches } from './blocks/Coaches';
import { CtaNewsletter } from './blocks/CtaNewsletter';
import { ContactForm } from './blocks/ContactForm';
import { Hero } from './blocks/Hero';
import { Highlight } from './blocks/Highlight';
import { LatestPosts } from './blocks/LatestPosts';
import { NewsletterSignup } from './blocks/NewsletterSignup';
import { Services } from './blocks/Services';
import { Testimonials } from './blocks/Testimonials';
import { TextImage } from './blocks/TextImage';
import { TrainingVideos } from './blocks/TrainingVideos';
import { Values } from './blocks/Values';
import type { BlockComponent, BlockProps } from './blocks/types';

function RichTextSection({ blok }: BlockProps<'rich_text'>) {
  return (
    <Section blok={blok} tone={blok.tone} width="narrow">
      <RichText doc={blok.body} />
    </Section>
  );
}

/**
 * Maps each section block in the CMS to its component. The mapped type makes it
 * a compile error to register a component against the wrong block's props.
 */
const registry: { [N in BlockName]?: BlockComponent<N> } = {
  hero: Hero,
  text_image: TextImage,
  services: Services,
  testimonials: Testimonials,
  call_to_action: CallToAction,
  newsletter_signup: NewsletterSignup,
  contact_form: ContactForm,
  rich_text: RichTextSection,
  latest_posts: LatestPosts,
  training_videos: TrainingVideos,
  coaches: Coaches,
  values: Values,
  cta_newsletter: CtaNewsletter,
  highlight: Highlight,
};

export function getBlockComponent(name: string): BlockComponent<BlockName> | undefined {
  return registry[name as BlockName] as BlockComponent<BlockName> | undefined;
}

type BlockRendererProps = {
  bloks: readonly Blok[] | undefined;
  ctx: RenderContext;
  /** In the editor, show unknown blocks so the coach knows something is wrong. */
  showUnknown?: boolean;
};

export function BlockRenderer({ bloks, ctx, showUnknown = false }: BlockRendererProps) {
  return (
    <>
      {(bloks ?? []).map((blok) => {
        const Component = getBlockComponent(blok.component);
        if (Component) return <Component key={blok._uid} blok={blok as never} ctx={ctx} />;
        if (!showUnknown) return null;
        return (
          <p key={blok._uid} role="alert" className="unknown-block">
            The &ldquo;{blok.component}&rdquo; block can&rsquo;t be shown on this page yet.
          </p>
        );
      })}
    </>
  );
}
