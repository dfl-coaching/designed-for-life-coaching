import { describe, expect, it } from 'vitest';
import type { Story } from '@/lib/storyblok/types';
import { instagramEmbed, toVideoSummaries, videoSource } from '@/lib/storyblok/videos';

describe('instagramEmbed', () => {
  it.each([
    ['https://www.instagram.com/reel/C9xYz_1-AbC/', 'https://www.instagram.com/reel/C9xYz_1-AbC/'],
    ['https://instagram.com/reel/C9xYz_1-AbC?igsh=abc123', 'https://www.instagram.com/reel/C9xYz_1-AbC/'],
    ['https://www.instagram.com/reels/C9xYz_1-AbC/', 'https://www.instagram.com/reel/C9xYz_1-AbC/'],
    ['https://www.instagram.com/p/C9xYz/', 'https://www.instagram.com/p/C9xYz/'],
    ['https://www.instagram.com/dflcoaching/reel/C9xYz/', 'https://www.instagram.com/reel/C9xYz/'],
    ['  https://www.instagram.com/tv/C9xYz  ', 'https://www.instagram.com/tv/C9xYz/'],
  ])('reads %s', (link, pageUrl) => {
    expect(instagramEmbed(link)).toEqual({ pageUrl, embedUrl: `${pageUrl}embed/` });
  });

  it.each([undefined, '', 'not a link', 'https://www.instagram.com/dflcoaching/', 'https://www.youtube.com/watch?v=abc', 'https://evil.example/reel/abc/'])(
    'ignores %s',
    (link) => {
      expect(instagramEmbed(link)).toBeNull();
    },
  );
});

describe('videoSource', () => {
  const base = { _uid: 'v', component: 'video' as const, title: 'Squat' };

  it('prefers an uploaded file, with captions when attached', () => {
    expect(
      videoSource({
        ...base,
        video_file: { id: 1, filename: 'https://a.storyblok.com/f/1/squat.mp4' },
        captions: { id: 2, filename: 'https://a.storyblok.com/f/1/squat.vtt' },
        instagram_url: 'https://www.instagram.com/reel/abc/',
      }),
    ).toEqual({ kind: 'file', src: 'https://a.storyblok.com/f/1/squat.mp4', captions: 'https://a.storyblok.com/f/1/squat.vtt' });
  });

  it('falls back to Instagram, then to "coming soon"', () => {
    expect(videoSource({ ...base, instagram_url: 'https://www.instagram.com/reel/abc/' }).kind).toBe('instagram');
    expect(videoSource({ ...base, video_file: { id: null, filename: '' }, instagram_url: 'typo' })).toEqual({ kind: 'none' });
  });
});

describe('toVideoSummaries', () => {
  const story = (slug: string, date: string | null, component = 'video'): Story =>
    ({
      id: 1,
      uuid: slug,
      name: slug,
      slug,
      full_slug: `videos/${slug}`,
      first_published_at: date,
      published_at: date,
      content: { _uid: slug, component, title: slug },
    }) as unknown as Story;

  it('lists only videos, newest first, with drafts last', () => {
    const list = toVideoSummaries([story('old', '2026-01-01'), story('draft', null), story('page', '2026-12-01', 'page'), story('new', '2026-06-01')]);
    expect(list.map((video) => video.title)).toEqual(['new', 'old', 'draft']);
  });
});
