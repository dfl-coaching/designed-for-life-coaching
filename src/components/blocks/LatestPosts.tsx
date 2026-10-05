import { Img, formatDate } from '../primitives';
import { Section, headingId } from '../Section';
import type { BlockProps } from './types';
import styles from './LatestPosts.module.css';

export function LatestPosts({ blok, ctx }: BlockProps<'latest_posts'>) {
  const limit = blok.count === 'all' ? ctx.posts.length : Number(blok.count ?? 3);
  const posts = ctx.posts.slice(0, limit);

  return (
    <Section blok={blok} tone={blok.tone} labelledBy={blok.heading ? headingId(blok) : undefined}>
      {blok.heading && (
        <h2 id={headingId(blok)} className={`heading-2 ${styles.heading}`}>
          {blok.heading}
        </h2>
      )}
      {posts.length === 0 ? (
        <p className="lead">New articles are on the way. Sign up to the newsletter to hear when they are published.</p>
      ) : (
        <ul className={styles.list} role="list">
          {posts.map((post) => (
            <li key={post.href} className={styles.item}>
              <Img asset={post.coverImage} sizes="(min-width: 960px) 30vw, 100vw" className={styles.image} />
              {post.publishedOn && (
                <time dateTime={post.publishedOn.replace(' ', 'T')} className={styles.date}>
                  {formatDate(post.publishedOn)}
                </time>
              )}
              <h3 className="heading-3">
                <a href={post.href} className={styles.link}>
                  {post.title}
                </a>
              </h3>
              {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
