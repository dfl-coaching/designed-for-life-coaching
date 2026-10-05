'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import type { NavItem } from './SiteHeader';
import styles from './SiteHeader.module.css';

/**
 * Collapsible menu for small screens. Without JavaScript the links simply stay
 * visible, so navigation never depends on this script loading.
 */
export function MenuToggle({ items }: { items: readonly NavItem[] }) {
  const [enhanced, setEnhanced] = useState(false);
  const [open, setOpen] = useState(false);
  const listId = useId();
  const pathname = usePathname();

  useEffect(() => setEnhanced(true), []);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return (
    <nav aria-label="Main" className={styles.nav} data-enhanced={enhanced || undefined} data-open={open || undefined}>
      {enhanced && (
        <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={listId} onClick={() => setOpen((value) => !value)}>
          {open ? 'Close menu' : 'Menu'}
        </button>
      )}
      <ul id={listId} className={styles.list} role="list">
        {items.map((item) => (
          <li key={item.href}>
            <a href={item.href} className={styles.link} aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}>
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function isCurrent(pathname: string | null, href: string): boolean {
  const normalise = (path: string) => path.replace(/\/+$/, '') || '/';
  return pathname !== null && normalise(pathname) === normalise(href);
}
