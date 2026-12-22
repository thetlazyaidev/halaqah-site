// "Full screen" on a phone, for the app on the home screen: a choice, off until someone asks for it. Off, the
// phone keeps its own bar with the time and the notifications (manifest: standalone). On, the first tap hides the phone's bars, for a phone
// allows that only after a tap; it is asked again after the app was left or the bars were pulled in. Kept on this phone only.
// A phone that took the app while it was `fullscreen` by its manifest hides the bar whatever this says, until the phone takes the new
// manifest by itself (some days) or the app is put on the home screen again: the row says so.
import { html, invalidate } from './ui.js';
import { t } from './i18n.js';

const KEY = 'hl.full', page = document.documentElement;
let on = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
const is = q => typeof matchMedia === 'function' && matchMedia(q).matches;
export const inApp = q => is('(pointer: coarse)') && is(q);
const can = () => !!page.requestFullscreen && inApp('(display-mode: fullscreen), (display-mode: standalone)');
const old = () => is('(display-mode: fullscreen)') && !document.fullscreenElement;
const hide = () => page.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* then the bars stay */ });

function set(yes) {
  on = !!yes; try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* only for now */ }
  if (on) hide(); else if (document.fullscreenElement) document.exitFullscreen().catch(() => { /* it is left with a swipe */ });
  invalidate();
}
// Not while something is written or picked, and never in an ordinary browser tab.
export function startFull() {
  if (!can()) return;
  document.addEventListener('click', e => {
    if (!on || document.fullscreenElement) return;
    const barred = Math.max(screen.width, screen.height) - Math.max(innerWidth, innerHeight) > 10 || Math.min(screen.width, screen.height) - Math.min(innerWidth, innerHeight) > 10;
    if (!barred || page.classList.contains('writing') || page.classList.contains('typing') || (e.target.closest && e.target.closest('input, textarea, select, label, [contenteditable], [target=_blank]'))) return;
    hide();
  }, true);
}
// The choice itself, beside "Larger letters": for Settings and, in its own dress, for the garden's menu. Nothing where a phone cannot do it.
export const fullRow = cls => {
  if (!can()) return '';
  const say = html`<span><b>${t('Full screen')}</b><small>${!on && old() ? t('This phone still opens the app without that bar. The bar comes back by itself within a few days, or at once if you take the app off your home screen and add it again.') : t('Hides the phone’s bar with the time and notifications. Only on this phone.')}</small></span>`, box = html`<input type="checkbox" role="switch" ${on ? 'checked' : ''} data-onchange="${() => set(!on)}">`;
  return cls ? html`<label class="${cls}">${box}<i class="hb-sw" aria-hidden="true"></i>${say}</label>` : html`<label class="cg-switch stg-row">${say}${box}<i aria-hidden="true"></i></label>`;
};
