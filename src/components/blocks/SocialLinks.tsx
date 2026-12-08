import { resolveLink } from '@/lib/storyblok/routes';
import type { BlockOf, Blok } from '@/lib/storyblok/types';
import styles from './Coaches.module.css';

/**
 * Instagram handles shown as icon chips. The icon is a generic camera: the official
 * Instagram glyph can be swapped in from Meta's brand resources if wanted.
 */
export function SocialLinks({ links, owner }: { links: readonly Blok[] | undefined; owner: string }) {
  const items = (links ?? []).filter((link): link is BlockOf<'nav_link'> => link.component === 'nav_link');
  if (items.length === 0) return null;

  return (
    <ul className={styles.social} role="list">
      {items.map((item) => {
        const resolved = resolveLink(item.link);
        if (!resolved) return null;
        return (
          <li key={item._uid}>
            <a href={resolved.href} className={styles.socialLink} target="_blank" rel="noopener noreferrer">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8.5h3l1.5-2.5h7L17 8.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z" />
                <circle cx="12" cy="13.5" r="3.2" />
              </svg>
              <span>{item.label}</span>
              <span className="visually-hidden"> ({owner} on Instagram, opens in a new tab)</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
