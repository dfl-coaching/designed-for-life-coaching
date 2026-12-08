import { storyblokEditable } from '@storyblok/js';
import type { BlockOf, RenderContext, Story } from '@/lib/storyblok/types';
import { BlockRenderer } from './BlockRenderer';
import { Img, RichText } from './primitives';
import styles from './StoryView.module.css';

type StoryViewProps = {
  story: Story;
  ctx: RenderContext;
  inEditor?: boolean;
};

/** Renders any routable story. Used by the static page and by the live preview. */
export function StoryView({ story, ctx, inEditor = false }: StoryViewProps) {
  const { content } = story;

  if (content.component === 'post') return <PostView post={content} ctx={ctx} />;
  if (content.component === 'page') {
    // Every page needs exactly one h1. The hero provides it; otherwise use the page name.
    const opensWithHero = content.body?.[0]?.component === 'hero';
    return (
      <div {...storyblokEditable(content)}>
        {!opensWithHero &&
          (content.hide_title ? (
            <h1 className="visually-hidden">{story.name}</h1>
          ) : (
            <header className={styles.pageHeader}>
              <h1 className={styles.title}>{story.name}</h1>
            </header>
          ))}
        <BlockRenderer bloks={content.body} ctx={ctx} showUnknown={inEditor} />
      </div>
    );
  }
  return null;
}

function PostView({ post, ctx }: { post: BlockOf<'post'>; ctx: RenderContext }) {
  const blog = ctx.posts.length > 0 ? '/blog/' : '/';

  return (
    <article {...storyblokEditable(post)} className={styles.post}>
      <header className={styles.header}>
        <a href={blog} className={styles.back}>
          All articles
        </a>
        <h1 className={styles.title}>{post.title}</h1>
      </header>
      <Img asset={post.cover_image} sizes="(min-width: 860px) 52rem, 100vw" className={styles.cover} priority />
      <RichText doc={post.body} className={`prose ${styles.body}`} />
    </article>
  );
}
