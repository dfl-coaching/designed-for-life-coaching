import type { Story, VideoSource, VideoStory, VideoSummary } from './types';

export function isVideo(story: Story): story is VideoStory {
  return story.content.component === 'video';
}

/**
 * Turns an Instagram reel or post link into its embed address. Accepts the links people
 * copy from the app or browser (with or without www, query strings or a trailing slash).
 * Returns null for anything that isn't an Instagram post, so a typo never breaks the page.
 */
export function instagramEmbed(link: string | undefined): { embedUrl: string; pageUrl: string } | null {
  if (!link?.trim()) return null;
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (!/^(www\.)?instagram\.com$/.test(url.hostname)) return null;
  const match = url.pathname.match(/^\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/);
  if (!match) return null;
  const type = match[1] === 'reels' ? 'reel' : match[1];
  const pageUrl = `https://www.instagram.com/${type}/${match[2]}/`;
  return { embedUrl: `${pageUrl}embed/`, pageUrl };
}

/** An uploaded file wins over an Instagram link, so the coach can swap a reel for a cleaner upload later. */
export function videoSource(content: VideoStory['content']): VideoSource {
  if (content.video_file?.filename) {
    return { kind: 'file', src: content.video_file.filename, captions: content.captions?.filename || undefined };
  }
  const instagram = instagramEmbed(content.instagram_url);
  return instagram ? { kind: 'instagram', ...instagram } : { kind: 'none' };
}

/** Newest first, like the blog. Unpublished drafts (no date) sink to the end. */
export function toVideoSummaries(stories: readonly Story[]): VideoSummary[] {
  return stories
    .filter(isVideo)
    .map((story) => ({
      id: story.uuid,
      title: story.content.title || story.name,
      summary: story.content.summary || undefined,
      poster: story.content.poster?.filename ? story.content.poster : undefined,
      source: videoSource(story.content),
      publishedOn: story.first_published_at || '',
    }))
    .sort((a, b) => b.publishedOn.localeCompare(a.publishedOn));
}
