// The site's name, in one place. Change it here and it changes on every screen.
// (The copies for other halaqah leaders get their own name here and in index.html, 404.html and manifest.webmanifest from the kit's set-up:
// tools/kit/template/tools/common.ps1, $NameSpots. A line changed there or here must still match.)
export let APP_NAME = 'My Halaqah';
// The same word in Arabic, shown above the name on the join page.
// Leave it empty ('') to hide it.
export let APP_NAME_AR = '';
// A line of the teacher's own under the name on the join page ('' shows none).
export let APP_LINE = '';

// All three can be changed in Settings, "This site" (kept at settings/name, which every visitor may read). What was read last is
// remembered on the device, so that the right name stands there from the first moment.
export const FIRST = { en: APP_NAME, ar: APP_NAME_AR, line: '' };
const KEEP = 'hl.site.name', text = (v, most, or) => (typeof v === 'string' ? v.trim().slice(0, most) : or);
export function setBrand(v) {
  const r = v && typeof v === 'object' ? v : {};
  APP_NAME = text(r.en, 24, '') || FIRST.en; APP_NAME_AR = text(r.ar, 24, FIRST.ar); APP_LINE = text(r.line, 80, '');
  if (typeof document !== 'undefined') document.title = APP_NAME;
}
export function keepBrand(v) { setBrand(v); try { if (v) localStorage.setItem(KEEP, JSON.stringify(v)); else localStorage.removeItem(KEEP); } catch { /* only for now */ } }
try { const v = JSON.parse(localStorage.getItem(KEEP) || 'null'); if (v) setBrand(v); } catch { /* the first name */ }
