'use client';

import { useId, useState, type ReactNode } from 'react';
import { responsiveImage } from '@/lib/storyblok/image';
import type { VideoSummary } from '@/lib/storyblok/types';
import { Img } from '../primitives';
import styles from './TrainingVideos.module.css';

type VideoCardProps = {
  video: VideoSummary;
  /** h3 under a section heading, h2 when the section has none. */
  headingLevel: 2 | 3;
};

/**
 * One training video.
 *
 * - Uploaded file: the browser's own player (keyboard and screen-reader friendly), nothing
 *   downloads until play is pressed, and captions show when a .vtt file is attached.
 * - Instagram: a cover with a play button. Instagram's player, and its cookies, only load
 *   after the visitor chooses to play, which keeps the page fast and private by default.
 * - Neither yet: the cover with a "Coming soon" label.
 */
export function VideoCard({ video, headingLevel }: VideoCardProps) {
  const titleId = useId();
  const Heading = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <div className={styles.media}>
        <Media video={video} titleId={titleId} />
      </div>
      <div className={styles.body}>
        <Heading id={titleId} className={styles.title}>
          {video.title}
        </Heading>
        {video.summary && <p className={styles.summary}>{video.summary}</p>}
        {video.source.kind === 'instagram' && (
          <a href={video.source.pageUrl} className={styles.external} target="_blank" rel="noopener noreferrer">
            Watch on Instagram<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        )}
      </div>
    </article>
  );
}

function Media({ video, titleId }: { video: VideoSummary; titleId: string }) {
  const { source } = video;

  if (source.kind === 'file') {
    const poster = responsiveImage(video.poster, [800])?.src;
    return (
      <video className={styles.video} controls preload="none" playsInline poster={poster} aria-labelledby={titleId}>
        <source src={source.src} type="video/mp4" />
        {source.captions && <track kind="captions" src={source.captions} srcLang="en" label="English" default />}
        <a href={source.src}>Download the video</a>
      </video>
    );
  }

  if (source.kind === 'instagram') return <InstagramPlayer video={video} embedUrl={source.embedUrl} />;

  return (
    <Cover video={video}>
      <span className={styles.badge}>Coming soon</span>
    </Cover>
  );
}

function InstagramPlayer({ video, embedUrl }: { video: VideoSummary; embedUrl: string }) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <iframe
        // The play button is gone, so keep keyboard users where they were: on the player.
        ref={(node) => node?.focus()}
        className={styles.frame}
        src={embedUrl}
        title={`${video.title} (Instagram video)`}
        allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
        allowFullScreen
      />
    );
  }

  return (
    <Cover video={video}>
      <button type="button" className={styles.play} onClick={() => setPlaying(true)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
          <path d="M8 5.5v13l11-6.5z" />
        </svg>
        <span className="visually-hidden">
          Play {video.title} (loads from Instagram)
        </span>
      </button>
    </Cover>
  );
}

function Cover({ video, children }: { video: VideoSummary; children: ReactNode }) {
  return (
    <div className={styles.cover}>
      {video.poster ? (
        <Img asset={video.poster} sizes="(min-width: 900px) 30vw, (min-width: 560px) 45vw, 100vw" className={styles.poster} />
      ) : (
        <div className={styles.posterBlank} aria-hidden="true" />
      )}
      {children}
    </div>
  );
}
