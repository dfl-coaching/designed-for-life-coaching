'use client';

import { useEffect, useState } from 'react';
import { THEME_CHANGE_EVENT, applyTheme, currentTheme, type Theme } from '@/lib/theme';
import styles from './SiteHeader.module.css';

/**
 * A toggle button: its name stays "Dark theme" and aria-pressed says whether it is on,
 * which is how screen readers expect a two-state control to behave. Hidden until
 * JavaScript runs, because without it the button could do nothing.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const sync = () => setTheme(currentTheme());
    sync();
    // Keep the button in step when the device switches theme while the page is open.
    document.documentElement.addEventListener(THEME_CHANGE_EVENT, sync);
    return () => document.documentElement.removeEventListener(THEME_CHANGE_EVENT, sync);
  }, []);

  if (theme === null) return null;
  const dark = theme === 'dark';

  return (
    <button
      type="button"
      className={styles.themeToggle}
      aria-pressed={dark}
      onClick={() => {
        const next: Theme = dark ? 'light' : 'dark';
        applyTheme(next);
        setTheme(next);
      }}
    >
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {dark ? (
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
      </svg>
      <span className="visually-hidden">Dark theme</span>
    </button>
  );
}
