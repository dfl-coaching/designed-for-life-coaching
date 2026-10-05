import type { ReactNode } from 'react';
import type { BlockName } from '@/lib/storyblok/schema';
import type { BlockOf, RenderContext } from '@/lib/storyblok/types';

export type BlockProps<N extends BlockName> = {
  blok: BlockOf<N>;
  ctx: RenderContext;
};

export type BlockComponent<N extends BlockName> = (props: BlockProps<N>) => ReactNode;
