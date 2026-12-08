/** Shared by the intro overlay and the end-to-end tests, so it stays free of CSS imports. */
export const INTRO_SESSION_KEY = 'dfl-intro-seen';

/** Total length of the intro; the attribute is removed after this as a safety net. */
const INTRO_MS = 2200;

/**
 * Runs in <head> before first paint, so the overlay never flashes for visitors who
 * shouldn't see it. Kept tiny and dependency-free on purpose.
 */
export const INTRO_SCRIPT = `(function(){try{
var d=document.documentElement;
if(matchMedia('(prefers-reduced-motion: reduce)').matches||sessionStorage.getItem('${INTRO_SESSION_KEY}'))return;
sessionStorage.setItem('${INTRO_SESSION_KEY}','1');
d.setAttribute('data-intro','play');
var end=function(){d.removeAttribute('data-intro');removeEventListener('keydown',end);removeEventListener('pointerdown',end);};
addEventListener('keydown',end);addEventListener('pointerdown',end);
setTimeout(end,${INTRO_MS});
}catch(e){}})();`;
