// The site's screens in other languages (PLAN.md C2, C5). Small on purpose: every page leans on it.
// HOW TO WRAP A SENTENCE (the English IS the key, so templates stay readable; a missing translation shows the English):
//   import { t, tn } from './i18n.js';
//   html`<h2>${t('You are in')}</h2>`                                  a fixed sentence
//   t('No halaqah is using the code {code}', { code: S.code })         a sentence with a name or a number in it: {name} is filled
//   tn(n, '{n} team in so far', '{n} teams in so far')                 a number of things: the right form for each language
//   tn(n, 'one form', 'other form', { n: '{n}' }).split('{n}')         to put markup around the number, keep {n} and split there
// Rules that keep the checks honest (tools/lang-check.js finds every key by reading the code):
//   - the English must be ONE literal in single quotes, written right in the call: t('…'), tn(n, '…', '…'), tIn(code, '…').
//     Never t(variable), never t('a' + b), never a template string. For a choice, write two calls: x ? t('Yes') : t('No').
//   - names, numbers and anything a person typed go in through {placeholders}, never glued to the sentence.
//   - NEVER pass through t(): Qur'an, hadith or du'a wording, 'Jazakum Allahu khayran', the teacher's own welcome and closing
//     words, the site's name and its Arabic name, team names, lesson titles, or anything a teacher or student typed.
//   - Every file's sentences belong to ONE pack (below). A file belongs to the base pack unless a comment line near its top says
//     otherwise, exactly in this form (tools/lang-check.js reads it):
//       // words: class            (or lead, or help)
// PACKS: a language is a few files, so that a guest's team phone never downloads the teacher pages' sentences.
//   app/lang/CODE.js          base: the join page, the team phones, the big screen, anything every page needs. Also holds `dir`,
//                             `plural` and `screens` (only here).
//   app/lang/CODE-class.js    class: the student page and the garden menus, sign-in, the account pages
//   app/lang/CODE-lead.js     lead: the teacher's pages, the remote
//   app/lang/CODE-help.js     help: the Help page's long prose
// A pack file is `export const words = { 'English': '…', 'one|other': ['…'] };` (a header comment with its glossary is welcome).
// A pack that has no file for the phone's language simply shows its sentences in English.
// A page asks for its pack with needWords('lead') (main.js does it for every route, from its table WORDS, before the first draw:
// a page needs nothing else). In English that only remembers the wish and fetches nothing. In another language it fetches that
// pack's file once, puts its words over the base words and redraws once; its promise settles when the words are in (at once in
// English, and never with an error: a missing file or a failed fetch leaves English). When the language is changed, every pack
// asked for in this visit is fetched for the new language together with the base file, before the switch, so the page changes
// in one redraw.
// HOW TO ADD A LANGUAGE: write app/lang/CODE.js (copy tr.js: `dir`, `plural`, `screens`, `words`), add its line to FILES below
// with a LITERAL path (sw.js finds the file by reading that path; a path made up at run time would not be kept on the phone),
// and its code to the rule for settings/langs in database.rules.json. Each pack file (CODE-class.js, CODE-lead.js, CODE-help.js)
// gets its own line in PACKS below, also with a LITERAL path; it may come later than the base file. Run tools/lang-check.js
// (`--todo class` lists the English of a pack to translate). The teacher switches it on in
// Settings > This site > Languages, "The screens in other languages". No speaker checks the files (PLAN.md decision 14):
// the translator reads every line through a second time itself.
// Which language a device shows (wanted() below): the one chosen from the list (KEEP, English too) when it is offered; a device
// that never chose follows its own language (the phone's first language in its settings) when that is offered; anything else is
// English. Which languages are offered is read once when a page with the language button or the language list is entered
// (lang-button.js readOffers: the start page, a team phone, the student's page, Settings) and kept on the device (OFFERED), so
// that the next visit opens in the right language at once (main.js waits for it before the first draw, startLang).
// What a phone pays: in English nothing is fetched and t() is one test and a return. A phone in another language fetches
// the base file once, and each pack file once when a page that needs it is opened (sw.js keeps them).
// Nothing here runs by itself: no timer stays, no listener stays.
import { invalidate } from './ui.js';

// Every language the site may offer, with its own name as its speakers write it (name) and its name in English (en: shown small
// under it in the language list, lang-button.js; not a t() key). Only those with a file in FILES can be switched on.
export const LANGUAGES = [
  { code: 'en', name: 'English', en: 'English', dir: 'ltr' },
  { code: 'ar', name: 'العربية', en: 'Arabic', dir: 'rtl' },
  { code: 'ur', name: 'اردو', en: 'Urdu', dir: 'rtl' },
  { code: 'tr', name: 'Türkçe', en: 'Turkish', dir: 'ltr' },
  { code: 'so', name: 'Soomaali', en: 'Somali', dir: 'ltr' },
  { code: 'fr', name: 'Français', en: 'French', dir: 'ltr' },
  { code: 'bn', name: 'বাংলা', en: 'Bengali', dir: 'ltr' },
  { code: 'fa', name: 'فارسی', en: 'Persian', dir: 'rtl' },
  { code: 'bs', name: 'Bosanski', en: 'Bosnian', dir: 'ltr' },
  { code: 'sq', name: 'Shqip', en: 'Albanian', dir: 'ltr' },
  { code: 'hi', name: 'हिन्दी', en: 'Hindi', dir: 'ltr' },
  { code: 'ps', name: 'پښتو', en: 'Pashto', dir: 'rtl' },
  { code: 'id', name: 'Bahasa Indonesia', en: 'Indonesian', dir: 'ltr' },
];
const FILES = {
  ar: () => import('../lang/ar.js'),
  ur: () => import('../lang/ur.js'),
  tr: () => import('../lang/tr.js'),
  so: () => import('../lang/so.js'),
  fr: () => import('../lang/fr.js'),
  bn: () => import('../lang/bn.js'),
  fa: () => import('../lang/fa.js'),
  bs: () => import('../lang/bs.js'),
  sq: () => import('../lang/sq.js'),
  hi: () => import('../lang/hi.js'),
  ps: () => import('../lang/ps.js'),
  id: () => import('../lang/id.js'),
};
export const hasFile = c => Object.prototype.hasOwnProperty.call(FILES, c);
// The other packs: one line per language and pack, written like the lines of FILES, for example in class:
//   tr: () => import(<the path ../lang/tr-class.js, in single quotes>),
const PACKS = {
  class: {
    ar: () => import('../lang/ar-class.js'),
    ur: () => import('../lang/ur-class.js'),
    tr: () => import('../lang/tr-class.js'),
    so: () => import('../lang/so-class.js'),
    fr: () => import('../lang/fr-class.js'),
    bn: () => import('../lang/bn-class.js'),
    fa: () => import('../lang/fa-class.js'),
    bs: () => import('../lang/bs-class.js'),
    sq: () => import('../lang/sq-class.js'),
    hi: () => import('../lang/hi-class.js'),
    ps: () => import('../lang/ps-class.js'),
    id: () => import('../lang/id-class.js'),
  },
  lead: {
    ar: () => import('../lang/ar-lead.js'),
    ur: () => import('../lang/ur-lead.js'),
    tr: () => import('../lang/tr-lead.js'),
    so: () => import('../lang/so-lead.js'),
    fr: () => import('../lang/fr-lead.js'),
    bn: () => import('../lang/bn-lead.js'),
    fa: () => import('../lang/fa-lead.js'),
    bs: () => import('../lang/bs-lead.js'),
    sq: () => import('../lang/sq-lead.js'),
    hi: () => import('../lang/hi-lead.js'),
    ps: () => import('../lang/ps-lead.js'),
    id: () => import('../lang/id-lead.js'),
  },
  help: {
    ar: () => import('../lang/ar-help.js'),
    ur: () => import('../lang/ur-help.js'),
    tr: () => import('../lang/tr-help.js'),
    so: () => import('../lang/so-help.js'),
    fr: () => import('../lang/fr-help.js'),
    bn: () => import('../lang/bn-help.js'),
    fa: () => import('../lang/fa-help.js'),
    bs: () => import('../lang/bs-help.js'),
    sq: () => import('../lang/sq-help.js'),
    hi: () => import('../lang/hi-help.js'),
    ps: () => import('../lang/ps-help.js'),
    id: () => import('../lang/id-help.js'),
  },
};
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const hasPack = (c, p) => own(PACKS, p) && own(PACKS[p], c);
export const nameOf = c => { for (const l of LANGUAGES) if (l.code === c) return l.name; return c; };
export const enNameOf = c => { for (const l of LANGUAGES) if (l.code === c) return l.en; return c; };

const KEEP = 'halaqah-lang', OFFERED = 'halaqah-langs';
const kept = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const keep = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* only for now */ } };

// code, words, rule: the language this phone has loaded (its base file and the packs asked for). shown, live: what THIS page shows.
// A page is shown in the phone's language only when every pack its address needs (main.js WORDS, pageWords) has a file for that
// language; on any other page the whole page is English: t() and tn() give the English, <html lang="en">, no dir (the
// lead's decision for C5). As pack files are added, those pages turn by themselves. The phone's choice itself is not changed.
let code = 'en', words = null, rule = null, shown = 'en', live = null, plur = null, needs = [], force = null;      // force: showIn
export const lang = () => shown;
export const dirOf = c => { for (const l of LANGUAGES) if (l.code === c) return l.dir; return 'ltr'; };

// A name, a number or anything typed that goes into a translated sentence is wrapped in the Unicode isolates (U+2068 ... U+2069),
// so that an Arabic team name in a Turkish sentence, or a Latin name in an Arabic one, keeps its own direction and does not pull
// the words around it. English is never touched (fill is then called with bare = true).
const fill = (s, vars, bare) => s.replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(vars, k) ? (bare ? String(vars[k]) : '\u2068' + vars[k] + '\u2069') : m));
// A fixed sentence in this page's language.
export function t(en, vars) {
  if (live === null) return vars ? fill(en, vars, true) : en;
  const w = live[en], s = typeof w === 'string' ? w : en;
  return vars ? fill(s, vars, false) : s;
}
// A sentence about a number: English has two forms (one, other). A language file gives its own forms, in the order its plural(n)
// counts them (Arabic will have six), under the key 'one|other'. {n} is the number, unless vars says otherwise.
export function tn(n, one, other, vars) {
  let s = n === 1 ? one : other;
  if (live !== null) {
    const w = live[one + '|' + other];
    if (typeof w === 'string') s = w;
    else if (Array.isArray(w) && w.length) { const i = plur ? plur(n) : 0; s = w[Math.max(0, Math.min(w.length - 1, i | 0))]; }
  }
  const v = { n }; if (vars) for (const k in vars) v[k] = vars[k];
  return fill(s, v, live === null);
}

// A language file, fetched once and kept for this visit (also to look at without switching: the checking page).
const files = {}, seen = {};
export function peek(c) {
  if (!hasFile(c)) return Promise.resolve(null);
  if (!files[c]) files[c] = FILES[c]().then(m => { seen[c] = m; return m; }, err => { delete files[c]; throw err; });
  return files[c];
}
export const loaded = c => !!seen[c];      // fetched already (peek)
// A sentence in a language this phone has NOT switched to, once peek(c) has fetched it; English until then. (Nothing uses it since
// the one-time offer was taken out; kept for a sentence that must be shown in another language than the page's.)
export function tIn(c, en, vars) {
  const m = seen[c], w = m && m.words && m.words[en];
  const s = typeof w === 'string' ? w : en;
  return vars ? fill(s, vars, typeof w !== 'string') : s;
}

// A pack file of a language, fetched once for this visit. Gives null (English for its sentences) when the language has no file for
// that pack or the fetch failed (then it is tried again next time it is asked for).
const packFiles = {};
function packOf(c, p) {
  if (!hasPack(c, p)) return Promise.resolve(null);
  const k = c + '-' + p;
  if (!packFiles[k]) packFiles[k] = PACKS[p][c]().then(m => m, err => { delete packFiles[k]; console.warn('language', k, err); return null; });
  return packFiles[k];
}
// The packs pages asked for in this visit (needWords), and those whose words are in `words` now.
const wished = {};
let merged = {};
const wishes = () => Object.keys(wished);
// The base file and every wished pack of a language, all together. A pack wished while they were on their way is fetched too.
function gather(c) {
  const names = wishes();
  return Promise.all([peek(c)].concat(names.map(p => packOf(c, p)))).then(list => (wishes().length !== names.length ? gather(c) : { base: list[0], names, packs: list.slice(1) }));
}

function apply(c, got) {
  const m = got ? got.base : null;
  code = m ? c : 'en'; rule = m && typeof m.plural === 'function' ? m.plural : null; merged = {};
  if (m) {
    words = Object.assign({}, m.words || {});
    got.names.forEach((p, i) => { merged[p] = true; const w = got.packs[i] && got.packs[i].words; if (w) Object.assign(words, w); });
  } else words = null;
  settle();
  invalidate();
}
// Which language this page shows (see `shown` above), and the page's lang and dir to match. A page with a language of its own
// (showIn: the big screen of a halaqah) shows that one, once its base file is in, whatever this device chose; English until then.
function settle() {
  let c = code, w = words, r = rule;
  if (force !== null) {
    const m = force !== 'en' ? seen[force] : null;
    c = m ? force : 'en'; w = m ? m.words || {} : null; r = m && typeof m.plural === 'function' ? m.plural : null;
  } else if (c !== 'en') for (const p of needs) if (!hasPack(c, p)) { c = 'en'; break; }
  shown = c; live = c === 'en' ? null : w; plur = c === 'en' ? null : r;
  const root = document.documentElement;
  if (root.lang !== c) root.lang = c;
  if (c !== 'en' && dirOf(c) === 'rtl') { if (root.dir !== 'rtl') root.dir = 'rtl'; } else if (root.hasAttribute('dir')) root.removeAttribute('dir');
}
// A page's own language, whatever this device chose (the big screen in the halaqah's language: sessions/CODE/meta/lang).
// It needs only the base file of that language (fetched once, as peek does); until it is in, and if it cannot be fetched, the page
// is English, as settle() falls back for any page. t(), tn(), lang() and <html lang dir> follow it; the device's own choice
// (KEEP) is not touched. showIn(null) gives the page back to the device's own language: the page calls it on leave().
export function showIn(c) {
  const f = c == null ? null : c !== 'en' && hasFile(c) ? c : 'en';
  if (f === force) return;
  force = f;
  if (f !== null && f !== 'en' && !seen[f]) peek(f).then(() => { if (force === f) { settle(); invalidate(); } }, err => console.warn('language', f, err));
  settle(); invalidate();
}

// A part of a page in a language other than the page's own (a lesson printed or handed out in Arabic while the print page's
// own buttons stay in the teacher's language). wordsFor(c, packs) fetches c's base file and those packs once (gives a promise of
// true when they are in, false when they could not be fetched); inLang(c, fn) runs fn with t() and tn() (so tl() and tln() too)
// giving c's sentences, and gives back what fn gave. Until wordsFor has brought them, and for English, fn runs in English. Only
// for markup made at once (a template): nothing fn leaves behind (a click handler) keeps that language.
const papers = {};
export function wordsFor(c, packs) {
  if (c === 'en' || !hasFile(c)) return Promise.resolve(true);
  if (papers[c]) return Promise.resolve(true);
  return Promise.all([peek(c)].concat(packs.map(p => packOf(c, p)))).then(list => {
    const m = list[0], w = Object.assign({}, (m && m.words) || {});
    list.slice(1).forEach(x => { if (x && x.words) Object.assign(w, x.words); });
    papers[c] = { words: w, plural: m && typeof m.plural === 'function' ? m.plural : null };
    return true;
  }, err => { console.warn('language', c, err); return false; });
}
export const wordsIn = c => c === 'en' || !!papers[c];
export function inLang(c, fn) {
  const p = c !== 'en' ? papers[c] : null, was = live, wasP = plur;
  live = p ? p.words : null; plur = p ? p.plural : null;
  try { return fn(); } finally { live = was; plur = wasP; }
}

// main.js, on every new address: the packs this page needs (its line in WORDS; [] for a page that needs only the base file).
// Gives true when what the page shows changed (main.js draws the page anew anyway).
export function pageWords(list) {
  needs = list.slice();
  const was = shown; settle();
  return was !== shown;
}
// Switch this phone's language, and remember it (a pick from the list). 'en' is remembered too: "this phone chose English", and then
// it no longer follows the phone's own language.
let want = 'en', pending = null;
export function setLang(c) {
  if (c !== 'en' && !hasFile(c)) return Promise.resolve(false);
  keep(KEEP, c); return use(c);
}
function use(c) {
  want = c;
  if (c === 'en') { pending = null; if (code !== 'en') apply('en', null); return Promise.resolve(true); }
  const p = gather(c).then(got => { if (want === c) apply(c, got); return true; }, err => { console.warn('language', c, err); return false; });
  pending = p; p.then(() => { if (pending === p) pending = null; });
  return p;
}

// A page says which pack its sentences are in (main.js, table WORDS). English: only remembered, nothing fetched. Another language:
// the pack's file is fetched once and put over the base words, with one redraw. Settles when the words are in; never fails.
export function needWords(p) {
  if (!own(PACKS, p)) return Promise.resolve(false);
  wished[p] = true;
  if (want === 'en') return Promise.resolve(true);
  if (pending || want !== code) return pending || Promise.resolve(true);      // a switch is under way: it brings this pack too (gather)
  if (merged[p]) return Promise.resolve(true);
  const c = code;
  if (!hasPack(c, p)) { merged[p] = true; return Promise.resolve(true); }      // no such file yet: its sentences show in English
  return packOf(c, p).then(m => {
    if (code !== c || want !== c || pending || merged[p]) return true;
    merged[p] = true;
    if (m && m.words) { words = Object.assign({}, words, m.words); settle(); invalidate(); }
    return true;
  });
}
// For main.js: the packs a page needs, waited for `ms` at the most. null when there is nothing to wait for (English, or all in).
export function waitWords(list, ms) {
  let wait = false;
  const all = list.map(p => { const w = needWords(p); if (want !== 'en' && (pending || !merged[p])) wait = true; return w; });
  if (!wait) return null;
  let timer = 0;
  return Promise.race([Promise.all(all), new Promise(res => { timer = setTimeout(res, ms); })]).then(() => { clearTimeout(timer); });
}
export const chosen = () => kept(KEEP);       // null: this phone has never chosen
// The phone's own language (its first one in the phone's settings), as a bare code ('ar' for 'ar-SA').
const phoneLang = () => { try { return String((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase().split('-')[0]; } catch (e) { return ''; } };

// Which languages the teacher offers (settings/langs), as last read; kept so that the button is there at once.
let offered = (kept(OFFERED) || '').split(',').filter(hasFile);
export const offers = () => offered;
// The language this device should show: its choice from the list when there is one, else the phone's own language; either only
// while it is offered and has a file. English otherwise.
function wanted() { const c = chosen(), w = c !== null ? c : phoneLang(); return w && w !== 'en' && offered.indexOf(w) >= 0 && hasFile(w) ? w : 'en'; }
// After a fresh read: remember it; a phone whose language is no longer offered shows English (its choice stays kept, for when it
// is offered again), and one whose language is offered again gets it back.
export function setOffers(v) {
  const list = v && typeof v === 'object' ? LANGUAGES.map(l => l.code).filter(k => v[k] === true && hasFile(k)) : [];      // (in the order of LANGUAGES)
  const was = offered.join(',');
  offered = list; keep(OFFERED, list.length ? list.join(',') : null);
  const now = wanted();
  if (now !== want) use(now); else if (was !== list.join(',')) invalidate();
}

// The big screen's language for one halaqah (sessions/CODE/meta/lang; view-tv.js shows it with showIn). Offered: the languages switched
// on in settings/langs that have a file (English always comes first, and is the absence of the key). This device remembers the last
// one it chose (TV_KEEP), and offers it again only while it is still switched on.
const TV_KEEP = 'halaqah-tvlang';
export const tvLangs = v => (v && typeof v === 'object' ? LANGUAGES.map(l => l.code).filter(c => c !== 'en' && v[c] === true && hasFile(c)) : []);
export const tvLast = list => { const c = kept(TV_KEEP); return c && list.indexOf(c) >= 0 ? c : 'en'; };
export const tvKeep = c => keep(TV_KEEP, c && c !== 'en' ? c : null);

// At start (main.js): with a language to show (wanted: a kept choice, or the phone's own language, still offered), the file is
// fetched before the first page is drawn. Gives null in English (nothing to wait for), else a promise that settles when the file
// is in, or after `ms` at the most (then English shows first, and the page changes when the file arrives). On a very first visit
// nothing is offered yet (OFFERED is not kept): the page shows in English and changes once, when readOffers() has read the list.
export function startLang(ms) {
  const c = wanted();
  if (c === 'en') return null;
  const got = use(c);
  return Promise.race([got, new Promise(res => setTimeout(res, ms))]);
}
