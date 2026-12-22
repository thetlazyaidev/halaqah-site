// Putting this site on a phone's home screen, like an app. `installHint()` is a small note for the
// student's page: on Android it offers the browser's own "install" question, on an iPhone it says
// in one line how to do it by hand. It never shows once the site was opened from the home screen,
// or after the student closed it (remembered on the device). Styles: css/install.css (`ins-`).
// words: class
// (the teacher's Settings page shows installGuide() too: main.js gives that page the class pack as well)
import { html, raw, invalidate } from './ui.js';
import { t } from './i18n.js';
import { put } from './class-words.js';
import { FIRST } from './brand.js';

const KEY = 'halaqah.installHint.off';
let offer = null;          // the browser's install question, kept until the student taps
let closed = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; invalidate(); });
window.addEventListener('appinstalled', () => { offer = null; close(); });

// True when the page was opened from the home-screen icon (Android, iPhone, or a desktop app window).
export const standalone = () => {
  try { return window.matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches || navigator.standalone === true; }
  catch { return false; }
};

const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function close() {
  closed = true;
  try { localStorage.setItem(KEY, '1'); } catch { /* private mode: it just comes back next time */ }
  invalidate();
}

async function ask() {
  const e = offer;
  if (!e) return;
  offer = null;
  try { e.prompt(); const r = await e.userChoice; if (r && r.outcome === 'accepted') close(); } catch { /* the browser said no */ }
  invalidate();
}

// The iPhone's Share symbol: a box with an arrow out of the top.
const SHARE = () => html`<svg class="ins-share" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="${t('Share')}"><path d="M12 3v11M8 7l4-4 4 4"/><path d="M8 11H6v10h12V11h-2"/></svg>`;
const MARK = raw('<span class="ins-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">'
  + '<rect x="5" y="5" width="14" height="14"/><rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="2.6"/></svg></span>');

const shut = () => html`<button class="ins-x" type="button" aria-label="${t('Close this note')}" title="${t('Close')}" data-onclick="${close}">×</button>`;
const NAME = FIRST.en;      // (the name on the home screen is the site's first name, not the one from Settings)

export function installHint() {
  if (closed || standalone()) return '';
  if (offer) {
    return html`<aside class="ins" aria-label="${t('Keep {name} on your home screen', { name: NAME })}">
      ${MARK}<p class="ins-text">${put(t('{keep} to open your garden in one tap.'), { keep: html`<b>${t('Keep {name} on your home screen', { name: NAME })}</b>` })}</p>
      <button class="btn primary ins-go" type="button" data-onclick="${ask}">${t('Add')}</button>${shut()}
    </aside>`;
  }
  if (iphone()) {
    return html`<aside class="ins" aria-label="${t('Keep {name} on your home screen', { name: NAME })}">
      ${MARK}<p class="ins-text"><b>${t('Keep {name} on your home screen:', { name: NAME })}</b> ${put(t('tap Share {icon}, then “Add to Home Screen”. The first time you open it from there, sign in once more.'), { icon: SHARE() })}</p>${shut()}
    </aside>`;
  }
  return '';
}

// Always there in the menu (the note above goes away for good once it was closed or the app was added): how to put this site on this phone,
// or on it again after it was taken off.
export function installGuide() {
  if (standalone()) return html`<p class="ins-text">${t('You are using {name} from your home screen now.', { name: NAME })}</p>`;
  const step = (n, s) => html`<li><i aria-hidden="true">${n}</i><span>${s}</span></li>`;
  // the bold words are the names of buttons in Safari and Chrome (in the phone's own language)
  const host = html`<b>${location.host}</b>`, dots = html`<b>⋮</b>`, b = s => html`<b>${s}</b>`;
  const list = iphone() ? [put(t('Open {host} in Safari.'), { host }), put(t('Tap Share {icon} at the edge of the screen.'), { icon: SHARE() }), put(t('Choose {a}, then {b}.'), { a: b(t('Add to Home Screen')), b: b(t('Add')) }), t('Open it from there and sign in once more.')]
    : /Android/i.test(navigator.userAgent) ? [put(t('Open {host} in Chrome.'), { host }), put(t('Tap the three dots {dots} at the top.'), { dots }), put(t('Choose {a} or {b}.'), { a: b(t('Add to Home screen')), b: b(t('Install app')) })]
    : [put(t('On your phone, open {host} in Safari (iPhone) or Chrome (Android).'), { host }), put(t('On an iPhone tap Share {icon}. On Android tap the three dots {dots}.'), { icon: SHARE(), dots }), put(t('Choose {a}.'), { a: b(t('Add to Home Screen')) })];
  return html`<div class="ins-guide"><p class="ins-text">${t('{name} is not in an app store. It is a website that your phone can keep on its home screen like an app. Your garden is safe: it stays with your account.', { name: NAME })}</p>
    ${offer ? html`<button class="btn primary ins-go" type="button" data-onclick="${ask}">${t('Add {name} now', { name: NAME })}</button>` : html`<ol>${list.map((s, i) => step(i + 1, s))}</ol>`}</div>`;
}