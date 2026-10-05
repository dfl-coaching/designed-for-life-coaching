'use client';

import { loadStoryblokBridge, registerStoryblokBridge } from '@storyblok/js';
import { useEffect, useState } from 'react';
import type { RenderContext, Story } from '@/lib/storyblok/types';
import { StoryView } from '../StoryView';

type LivePreviewProps = {
  story: Story;
  ctx: RenderContext;
};

/**
 * Used only on the preview deployment. Inside the Storyblok visual editor it
 * re-renders the page on every keystroke and makes blocks clickable. Outside the
 * editor it behaves exactly like the static page.
 */
export function LivePreview({ story: initialStory, ctx }: LivePreviewProps) {
  const [story, setStory] = useState(initialStory);
  const [inEditor, setInEditor] = useState(false);

  useEffect(() => {
    const storyId = new URLSearchParams(window.location.search).get('_storyblok');
    if (!storyId) return;

    setInEditor(true);
    void loadStoryblokBridge();
    registerStoryblokBridge(initialStory.id, (updated) => setStory(updated as Story));
  }, [initialStory.id]);

  return <StoryView story={story} ctx={ctx} inEditor={inEditor} />;
}
