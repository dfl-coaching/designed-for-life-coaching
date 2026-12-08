import type { SiteConfigStory } from '@/lib/storyblok/types';
import { toNavItems } from './SiteHeader';
import styles from './SiteFooter.module.css';

export function SiteFooter({ config }: { config: SiteConfigStory['content'] | null }) {
  const siteName = config?.site_name ?? 'Designed For Life';
  const links = toNavItems(config?.footer_links);

  return (
    <footer className={`${styles.footer} on-dark`}>
      <div className={styles.inner}>
        <div className={styles.about}>
          <p className={styles.name}>{siteName}</p>
          {config?.footer_text && <p className={styles.text}>{config.footer_text}</p>}
        </div>
        {links.length > 0 && (
          <ul className={styles.links} role="list">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                  {link.label}
                  {link.newTab && <span className="visually-hidden"> (opens in a new tab)</span>}
                </a>
              </li>
            ))}
          </ul>
        )}
        <p className={styles.legal}>
          &copy; {new Date().getFullYear()} {siteName}
        </p>
      </div>
    </footer>
  );
}
