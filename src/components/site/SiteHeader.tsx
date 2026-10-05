import { resolveLink } from '@/lib/storyblok/routes';
import type { BlockOf, Blok, SiteConfigStory } from '@/lib/storyblok/types';
import { Img } from '../primitives';
import { MenuToggle } from './MenuToggle';
import styles from './SiteHeader.module.css';

export type NavItem = { label: string; href: string };

export function toNavItems(links: readonly Blok[] | undefined): NavItem[] {
  return (links ?? [])
    .filter((link): link is BlockOf<'nav_link'> => link.component === 'nav_link')
    .flatMap((link) => {
      const resolved = resolveLink(link.link);
      return resolved && link.label ? [{ label: link.label, href: resolved.href }] : [];
    });
}

export function SiteHeader({ config }: { config: SiteConfigStory['content'] | null }) {
  const siteName = config?.site_name ?? 'Designed for Life';
  const items = toNavItems(config?.navigation);

  return (
    <header className={styles.header}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className={styles.bar}>
        <a href="/" className={styles.brand}>
          {config?.logo?.filename ? <Img asset={{ ...config.logo, alt: siteName }} sizes="10rem" className={styles.logo} priority /> : siteName}
        </a>
        {items.length > 0 && <MenuToggle items={items} />}
      </div>
    </header>
  );
}
