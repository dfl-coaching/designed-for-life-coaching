import { resolveLink } from '@/lib/storyblok/routes';
import type { BlockOf, Blok, SiteConfigStory } from '@/lib/storyblok/types';
import { LogoMark } from './LogoMark';
import { MenuToggle } from './MenuToggle';
import { ThemeToggle } from './ThemeToggle';
import styles from './SiteHeader.module.css';

export type NavItem = {
  label: string;
  href: string;
  /** Styled as a button, e.g. "Connect on WhatsApp". */
  emphasis: boolean;
  /** External links set to open in a new tab in Storyblok. */
  newTab: boolean;
};

export function toNavItems(links: readonly Blok[] | undefined): NavItem[] {
  return (links ?? [])
    .filter((link): link is BlockOf<'nav_link'> => link.component === 'nav_link')
    .flatMap((link) => {
      const resolved = resolveLink(link.link);
      if (!resolved || !link.label) return [];
      return [{ label: link.label, href: resolved.href, emphasis: link.style === 'button', newTab: resolved.external && link.link.target === '_blank' }];
    });
}

export function SiteHeader({ config }: { config: SiteConfigStory['content'] | null }) {
  const siteName = config?.site_name ?? 'Designed For Life';
  const items = toNavItems(config?.navigation);

  return (
    <header className={styles.header}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className={styles.bar}>
        <a href="/" className={styles.brand}>
          <LogoMark />
          <span className={styles.brandText}>
            <span className={styles.name}>{siteName}</span>
            {config?.tagline && <span className={styles.tagline}>{config.tagline}</span>}
          </span>
        </a>
        <div className={styles.actions}>
          {items.length > 0 && <MenuToggle items={items} />}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
