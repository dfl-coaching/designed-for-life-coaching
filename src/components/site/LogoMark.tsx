import styles from './SiteHeader.module.css';

const SHOULDERS = 'M46 71H220A46 46 0 0 1 220 163H143V135H123V163H46A46 46 0 0 1 46 71ZM46.0 99H101.0A18.0 18.0 0 0 1 101.0 135H46.0A18.0 18.0 0 0 1 46.0 99ZM165.0 99H220.0A18.0 18.0 0 0 1 220.0 135H165.0A18.0 18.0 0 0 1 165.0 99Z';
const SPINE = 'M51.5 190H107.5A16.5 16.5 0 0 1 107.5 223H51.5A16.5 16.5 0 0 1 51.5 190ZM158.5 190H214.5A16.5 16.5 0 0 1 214.5 223H158.5A16.5 16.5 0 0 1 158.5 190ZM70.0 246H107.0A17.0 17.0 0 0 1 107.0 280H70.0A17.0 17.0 0 0 1 70.0 246ZM159.0 246H196.0A17.0 17.0 0 0 1 196.0 280H159.0A17.0 17.0 0 0 1 159.0 246ZM109.5 305H156.5A16.5 16.5 0 0 1 156.5 338H109.5A16.5 16.5 0 0 1 109.5 305Z';

/**
 * The Designed For Life mark: a figure with an amber head, open shoulders and a spine of
 * paired vertebrae tapering to a single base.
 *
 * Decorative here, because the site name is written next to it in the header link.
 * The body colour comes from CSS (navy in the light theme, white in the dark theme).
 */
export function LogoMark() {
  return (
    <svg className={styles.mark} viewBox="0 0 266 338" aria-hidden="true" focusable="false">
      <circle cx="133" cy="30" r="29" fill="#f4b740" />
      <path className={styles.markBody} fillRule="evenodd" d={SHOULDERS} />
      <path className={styles.markBody} d={SPINE} />
    </svg>
  );
}
