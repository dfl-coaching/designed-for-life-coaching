import type { Asset } from './types';

const STORYBLOK_ASSET_HOST = /^https:\/\/a(-[a-z]+)?\.storyblok\.com\//;
const DIMENSIONS_IN_PATH = /\/(\d+)x(\d+)\//i;

export type ResponsiveImage = {
  src: string;
  srcSet?: string;
  width?: number;
  height?: number;
  alt: string;
};

/**
 * Builds a responsive <img> source using Storyblok's image service, which resizes
 * and converts to WebP/AVIF on the fly. This replaces next/image, which a static
 * export cannot use.
 *
 * Width and height come from the asset URL so the browser reserves space and the
 * layout does not jump while images load.
 */
export function responsiveImage(asset: Asset | undefined, widths: readonly number[] = [480, 800, 1200, 1600]): ResponsiveImage | null {
  if (!asset?.filename) return null;

  const alt = asset.alt ?? '';
  const isStoryblokAsset = STORYBLOK_ASSET_HOST.test(asset.filename);
  const dimensions = asset.filename.match(DIMENSIONS_IN_PATH);
  const width = dimensions ? Number(dimensions[1]) : undefined;
  const height = dimensions ? Number(dimensions[2]) : undefined;

  if (!isStoryblokAsset) return { src: asset.filename, alt, width, height };

  // Never upscale beyond the original.
  const usable = width ? widths.filter((w) => w <= width) : [...widths];
  const candidates = usable.length > 0 ? usable : [width ?? 800];
  const largest = Math.max(...candidates);
  const focal = asset.focus ? `:focal(${asset.focus})` : '';
  const transform = (w: number) => `${asset.filename}/m/${w}x0/filters:quality(80)${focal}`;

  return {
    src: transform(largest),
    srcSet: candidates.map((w) => `${transform(w)} ${w}w`).join(', '),
    width,
    height,
    alt,
  };
}
