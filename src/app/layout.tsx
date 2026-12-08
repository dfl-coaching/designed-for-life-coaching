import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site/SiteFooter';
import { INTRO_SCRIPT, IntroOverlay } from '@/components/site/IntroOverlay';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SHARE_IMAGE } from '@/lib/config';
import { businessGraph, toJsonLd } from '@/lib/structured-data';
import { getSiteConfig, isPreviewBuild, siteUrl } from '@/lib/storyblok';
import { THEME_SCRIPT } from '@/lib/theme';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig();
  const siteName = config?.content.site_name ?? 'Designed For Life';

  return {
    metadataBase: new URL(siteUrl),
    title: { default: siteName, template: `%s | ${siteName}` },
    openGraph: { siteName, locale: 'en_GB', type: 'website', images: [SHARE_IMAGE] },
    // Keep the preview deployment out of search results.
    robots: isPreviewBuild ? { index: false, follow: false } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: '#0b1f3a',
  colorScheme: 'light dark',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const config = await getSiteConfig();

  return (
    // The theme and intro scripts set data-theme and data-intro on <html> before React hydrates.
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,400..800;1,400&display=swap"
        />
      </head>
      <body>
        {/* Tells search engines who the business is and where it trains. Kept out of the preview site. */}
        {!isPreviewBuild && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(businessGraph(siteUrl, `${siteUrl}/apple-icon.png`)) }} />
        )}
        <IntroOverlay siteName={config?.content.site_name ?? 'Designed For Life'} />
        <SiteHeader config={config?.content ?? null} />
        <main id="main">{children}</main>
        <SiteFooter config={config?.content ?? null} />
      </body>
    </html>
  );
}
