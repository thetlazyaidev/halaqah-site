// The phone's keyboard inside the app on the home screen. Left to itself the phone pushes the whole picture up when the keyboard comes,
// background and all. Here the keyboard is laid over the page instead (VirtualKeyboard, Chrome on Android): the garden and the background
// stay where they are, a sheet moves up to stand on the keyboard (base.css, html.typing), and a page moves only as far as the field
// being written in needs, and back afterwards. --kb: how high the keyboard is; --lift: how far the page has moved.
const page = document.documentElement, GAP = 14;
const writes = el => !!el && (el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|color|file|time|date)$/.test(el.type)));
const vk = typeof navigator !== 'undefined' ? navigator.virtualKeyboard : null;
let kb = 0, lift = 0, timer = 0, on = false;

function show(px) {
  kb = px; if (!px) lift = 0;
  page.style.setProperty('--kb', kb + 'px'); page.style.setProperty('--lift', lift + 'px');
  page.classList.toggle('typing', kb > 0); window.dispatchEvent(new Event('halaqah-keyboard'));
  if (kb) requestAnimationFrame(reach);
}
// Brings the field above the keyboard: first by scrolling the box it stands in, then by moving the page.
function reach() {
  const el = document.activeElement; if (!kb || !writes(el)) return;
  const app = document.getElementById('app'), held = !!el.closest('.modal, .pg-over');
  const need = () => { const r = el.getBoundingClientRect(), due = held ? 0 : lift + (parseFloat(getComputedStyle(app).top) || 0); return Math.min(r.bottom - due - (innerHeight - kb - GAP), r.top - due - GAP); };      // due: what the page is still moving
  for (let p = el.parentElement, n = need(); p && p !== document.body && n > 0; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { p.scrollTop += n; n = need(); }
  }
  const n = need();
  if (!held && (n > 0 || (n < 0 && lift))) { lift = Math.max(0, lift + Math.ceil(n)); page.style.setProperty('--lift', lift + 'px'); }
}

// Rehearsal's little screens are pages of their own and cannot see the keyboard: there the phone does it its own way.
export function letPhone(yes) { if (vk && on) { vk.overlaysContent = !yes; if (yes) show(0); } }

export function startKeyboard() {
  if (!vk) return false;
  on = true; vk.overlaysContent = true;
  vk.addEventListener('geometrychange', () => { clearTimeout(timer); show(Math.round(vk.boundingRect.height)); });
  document.addEventListener('focusin', e => {
    if (!writes(e.target) || !vk.overlaysContent) return;
    if (kb) { requestAnimationFrame(reach); return; }
    // a phone that does not say how high its keyboard is: about half the screen is kept free
    clearTimeout(timer); timer = setTimeout(() => { if (!kb && document.activeElement === e.target) show(Math.round(innerHeight * 0.45)); }, 900);
  });
  document.addEventListener('focusout', () => { clearTimeout(timer); timer = setTimeout(() => { if (!writes(document.activeElement) && !vk.boundingRect.height) show(0); }, 120); });
  return true;
}
