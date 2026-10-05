import { renderRichText } from '@storyblok/richtext';
import type { ReactNode } from 'react';
import { responsiveImage } from '@/lib/storyblok/image';
import { resolveLink } from '@/lib/storyblok/routes';
import type { Asset, MultiLink, RichTextDoc } from '@/lib/storyblok/types';

type ImgProps = {
  asset: Asset | undefined;
  /** Tells the browser how wide the image renders, so it picks the right file. */
  sizes: string;
  className?: string;
  priority?: boolean;
};

export function Img({ asset, sizes, className, priority = false }: ImgProps) {
  const image = responsiveImage(asset);
  if (!image) return null;

  return (
    <img
      src={image.src}
      srcSet={image.srcSet}
      sizes={image.srcSet ? sizes : undefined}
      width={image.width}
      height={image.height}
      alt={image.alt}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
    />
  );
}

type ButtonLinkProps = {
  link: MultiLink | undefined;
  label: string | undefined;
  variant?: 'primary' | 'secondary';
};

/** Renders nothing unless both a label and a working link are set, so half-filled fields never show a broken button. */
export function ButtonLink({ link, label, variant = 'primary' }: ButtonLinkProps) {
  const resolved = resolveLink(link);
  if (!resolved || !label) return null;

  return (
    <a
      href={resolved.href}
      className={`button button-${variant}`}
      {...(resolved.external && link?.target === '_blank' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {label}
    </a>
  );
}

type TextLinkProps = { link: MultiLink | undefined; children: ReactNode; className?: string };

export function TextLink({ link, children, className }: TextLinkProps) {
  const resolved = resolveLink(link);
  if (!resolved) return null;
  return (
    <a href={resolved.href} className={className}>
      {children}
    </a>
  );
}

/**
 * Rich text from Storyblok rendered to HTML. The content is written by the site
 * owner in the CMS, not by visitors, so injecting it is safe.
 */
export function RichText({ doc, className = 'prose' }: { doc: RichTextDoc | undefined; className?: string }) {
  if (!doc) return null;
  const html = renderRichText(doc);
  if (!html) return null;
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function formatDate(iso: string): string {
  const date = new Date(iso.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}
