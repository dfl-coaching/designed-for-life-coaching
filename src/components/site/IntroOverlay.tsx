import styles from './IntroOverlay.module.css';

export { INTRO_SCRIPT } from '@/lib/intro';

/**
 * First-visit intro: the site name rises in word by word over a drawing amber line,
 * then the navy panel sweeps up to reveal the page. About 1.6 seconds in total.
 *
 * It only shows when INTRO_SCRIPT (src/lib/intro.ts) marks the page with data-intro="play",
 * which happens once per browser session, never when the visitor prefers reduced
 * motion, and never without JavaScript. Any key press or tap skips it. The overlay
 * is hidden from assistive technology, so the page underneath is usable throughout.
 */
export function IntroOverlay({ siteName }: { siteName: string }) {
  const words = siteName.split(/\s+/).filter(Boolean);

  return (
    <div className={styles.overlay} aria-hidden="true">
      <div className={styles.lockup}>
        <p className={styles.name}>
          {words.map((word, index) => (
            <span key={`${word}-${index}`} className={styles.mask}>
              <span className={styles.word} style={{ animationDelay: `${120 + index * 90}ms` }}>
                {word}
              </span>
            </span>
          ))}
        </p>
        <span className={styles.line} />
      </div>
    </div>
  );
}
