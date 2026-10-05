import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';
import { getSiteConfig, isPreviewBuild, siteUrl } from '@/lib/storyblok';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig();
  const siteName = config?.content.site_name ?? 'Designed for Life';

  return {
    metadataBase: new URL(siteUrl),
    title: { default: siteName, template: `%s | ${siteName}` },
    openGraph: { siteName, locale: 'en_GB', type: 'website' },
    // Keep the preview deployment out of search results.
    robots: isPreviewBuild ? { index: false, follow: false } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: '#1f2a33',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const config = await getSiteConfig();

  return (
    <html lang="en-GB">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,600..800&display=swap"
        />
      </head>
      <body>
        <SiteHeader config={config?.content ?? null} />
        <main id="main">{children}</main>
        <SiteFooter config={config?.content ?? null} />
      </body>
    </html>
  );
}
