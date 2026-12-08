import { ButtonLink } from '../primitives';
import { Section, headingId } from '../Section';
import type { BlockProps } from './types';
import { VideoCard } from './VideoCard';
import styles from './TrainingVideos.module.css';

/** Lists videos from the Videos folder, newest first: all of them on the Training videos page, a few elsewhere. */
export function TrainingVideos({ blok, ctx }: BlockProps<'training_videos'>) {
  const limit = blok.count === 'all' || !blok.count ? ctx.videos.length : Number(blok.count);
  const videos = ctx.videos.slice(0, limit);
  const labelledBy = blok.heading ? headingId(blok) : undefined;

  return (
    <Section blok={blok} tone={blok.tone} labelledBy={labelledBy}>
      {(blok.heading || blok.intro) && (
        <header className={styles.header}>
          {blok.heading && (
            <h2 id={labelledBy} className="heading-2">
              {blok.heading}
            </h2>
          )}
          {blok.intro && <p className="lead">{blok.intro}</p>}
        </header>
      )}
      {videos.length === 0 ? (
        <p className="lead">New training videos are on the way. Follow us on Instagram to see them first.</p>
      ) : (
        <ul className={styles.grid} role="list">
          {videos.map((video) => (
            <li key={video.id}>
              <VideoCard video={video} headingLevel={blok.heading ? 3 : 2} />
            </li>
          ))}
        </ul>
      )}
      {blok.link_label && (
        <div className={styles.more}>
          <ButtonLink link={blok.link} label={blok.link_label} variant="secondary" />
        </div>
      )}
    </Section>
  );
}
