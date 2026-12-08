export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'dfl-theme';

/** Fired on <html> when the theme changes without the toggle, e.g. the device switches to dark at sunset. */
export const THEME_CHANGE_EVENT = 'dfl-themechange';

/**
 * Runs in <head> before first paint, so the page never flashes the wrong theme.
 *
 * The device or browser setting decides by default, and the page follows it live if it
 * changes while open. Tapping the toggle overrides it for the rest of the visit only
 * (sessionStorage), so the next visit follows the device again. Older versions saved the
 * choice permanently in localStorage; that is cleared so those visitors follow their device too.
 * Without JavaScript the site stays in the light theme.
 */
export const THEME_SCRIPT = `(function(){try{
var d=document.documentElement,k='${THEME_STORAGE_KEY}',q=matchMedia('(prefers-color-scheme: dark)');
try{localStorage.removeItem(k)}catch(e){}
function chosen(){try{var t=sessionStorage.getItem(k);return t==='light'||t==='dark'?t:null}catch(e){return null}}
function set(t){d.setAttribute('data-theme',t)}
set(chosen()||(q.matches?'dark':'light'));
q.addEventListener('change',function(e){if(chosen())return;set(e.matches?'dark':'light');d.dispatchEvent(new Event('${THEME_CHANGE_EVENT}'))});
}catch(e){}})();`;

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    sessionStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked (private mode); the choice then lasts for this page only.
  }
}

export function currentTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}
