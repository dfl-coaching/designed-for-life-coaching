// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { VideoCard } from '@/components/blocks/VideoCard';
import type { VideoSummary } from '@/lib/storyblok/types';

const poster = { id: 1, filename: 'https://a.storyblok.com/f/1/800x1000/cover.jpg', alt: 'Louis demonstrating a squat' };

const video = (source: VideoSummary['source']): VideoSummary => ({
  id: 'v1',
  title: 'Squat basics',
  summary: 'Build strong legs safely.',
  poster,
  source,
  publishedOn: '2026-11-01',
});

afterEach(cleanup);

describe('VideoCard', () => {
  it('plays an uploaded video in the native player, downloading nothing until play', () => {
    const { container } = render(
      <VideoCard video={video({ kind: 'file', src: 'https://a.storyblok.com/f/1/squat.mp4', captions: 'https://a.storyblok.com/f/1/squat.vtt' })} headingLevel={3} />,
    );
    const player = container.querySelector('video')!;
    expect(player).toHaveProperty('controls', true);
    expect(player.getAttribute('preload')).toBe('none');
    expect(player.getAttribute('autoplay')).toBeNull();
    expect(player.getAttribute('poster')).toContain('cover.jpg');
    // Named by the visible title, with English captions on by default.
    expect(screen.getByRole('heading', { level: 3, name: 'Squat basics' }).id).toBe(player.getAttribute('aria-labelledby'));
    const track = container.querySelector('track')!;
    expect(track.getAttribute('kind')).toBe('captions');
    expect(track.hasAttribute('default')).toBe(true);
  });

  it('loads Instagram only after the visitor presses play, then focuses the player', () => {
    const { container } = render(
      <VideoCard
        video={video({ kind: 'instagram', embedUrl: 'https://www.instagram.com/reel/abc/embed/', pageUrl: 'https://www.instagram.com/reel/abc/' })}
        headingLevel={3}
      />,
    );
    expect(container.querySelector('iframe')).toBeNull();
    expect(screen.getByRole('link', { name: /watch on instagram/i }).getAttribute('href')).toBe('https://www.instagram.com/reel/abc/');

    fireEvent.click(screen.getByRole('button', { name: 'Play Squat basics (loads from Instagram)' }));

    const frame = container.querySelector('iframe')!;
    expect(frame.getAttribute('src')).toBe('https://www.instagram.com/reel/abc/embed/');
    expect(frame.getAttribute('title')).toBe('Squat basics (Instagram video)');
    expect(document.activeElement).toBe(frame);
  });

  it('shows "Coming soon" with no player when there is no video yet', () => {
    const { container } = render(<VideoCard video={video({ kind: 'none' })} headingLevel={2} />);
    expect(screen.getByText('Coming soon')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Squat basics' })).toBeTruthy();
    expect(container.querySelector('video, iframe, button')).toBeNull();
    expect(screen.getByRole('img', { name: 'Louis demonstrating a squat' })).toBeTruthy();
  });
});
