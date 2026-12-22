// A lesson written once in English, shown in each phone's own language (PLAN.md C4, design). Small on purpose: the
// team phones and the big screen import it. The teacher's side (the request, the reply, saving, what the remote sends) is in
// lesson-say.js, loaded only when it is needed.
// THE IDEA. A lesson's words are cut into lines (one point of a slide, one option, one sentence of a long line). Each line has a
// key: a hash of the English line itself (wkey). A translation is a dictionary KEY -> that line in one language, kept beside the
// lesson at words/UID/LID/LANG (lessons.js wordsAt). In a halaqah the remote also writes sessions/CODE/say/LANG: the entries for
// what `pub` shows right now, nothing more (no coming question, no answer before its time).
// A phone (or the big screen) whose language is not English listens to sessions/CODE/say/<its language> only, keeps every line it
// heard for the whole visit (hear), and shows each lesson word through lw / lwText / lwPub: the translation when it has one, else
// the English. Because the key IS the English line, a sentence the teacher changed falls back to English by itself.
// WHAT A PHONE PAYS. In English: nothing. No listener is attached, nothing is fetched, and lw / lwText / lwPub are one test and a
// return (the word store is null). In another language: one listener on a small record, and one copy of `pub` per change of `pub`
// or of the words (lwPub keeps the last one). Nothing here runs by itself: no timer, no listener of its own.
// Never through these: Qur'an, hadith or du'a wording (the ayah and memorise blocks are never cut into lines), the guess's number,
// team names, anything a student typed.
// TYPED ANSWERS. What the teams may type for an answer (FILL IN, CLUE BY CLUE, a TOP ANSWERS line) in one language is
// kept in the same dictionary, under a key of its own (akey, never the key of a shown line): the words, parted by " / ", the first the
// one in that language's own letters. Only the remote reads them all (blocks.js alsoAccept, for marking). A phone hears them with the
// reveal and not before (lesson-say.js sayOf), and shows the first in place of the English answer (lwPub).
import { invalidate, arr, raw } from './ui.js';
import { lang } from './i18n.js';

export const LINE_MAX = 600;       // a translated line, at most (database.rules.json: words, say)
export const ASK_MAX = 400;        // an English line longer than this (after cutting at its sentence ends) stays in English
const CUT_AT = 280;                // a line longer than this is cut at its sentence ends, each sentence a line of its own
// The languages a lesson's words may be kept in (database.rules.json: words/$uid/$lid/$lang and sessions/$code/say/$lang).
export const WORD_LANGS = ['ar', 'ur', 'tr', 'so', 'fr', 'bn', 'fa', 'bs', 'sq', 'hi', 'ps', 'id'];

// ---------- lines and keys ----------

// The key of one line: the line with its spaces tidied, hashed (cyrb53, 53 bits) and written in base 36 (at most 11 letters).
export function wkey(line) {
  const s = String(line == null ? '' : line).replace(/\s+/g, ' ').trim();
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

// The key of a typed answer's words in other languages: made from the FIRST answer the question accepts (on a TOP ANSWERS line: its
// text), so that a spelling added later keeps the translations and another first answer lets them go. The mark in front keeps it apart
// from the key of a shown line with the same words. '' when there is no answer.
export function akey(first) {
  const s = String(first == null ? '' : first).replace(/\s+/g, ' ').trim().toLowerCase();
  return s ? wkey('\u0001' + s) : '';
}
// The words kept under it, one by one.
export const wordsIn = kept => (typeof kept === 'string' ? kept.split('/').map(w => w.trim()).filter(Boolean) : []);

// A point mark at the start of a line ("- ", "• ", "* ") stays as it is; the words after it are the line.
const MARK = /^\s*(?:[-\u2022*\u2013]\s+)?/;
// A long line is cut at its sentence ends (. ! ? and the Arabic question mark and full stop), each sentence with its closing quote.
const SENTENCE = /[^.!?\u061F\u06D4]+(?:[.!?\u061F\u06D4]+["'\u201D\u2019)\]]*|$)\s*/g;
const LETTER = /\p{L}/u;
function bitsOf(body) {
  const t = body.trim();
  if (t.length <= CUT_AT) return [t];
  const m = t.match(SENTENCE);
  return m && m.length > 1 ? m.map(x => x.trim()).filter(Boolean) : [t];
}
// The lines of one field (a slide's points, a question, an option): what a translation is asked and kept for. Lines with no letter
// (a number, a dash) and lines too long to ask are left out: they always show as written.
export function textLines(text) {
  const out = [];
  if (typeof text !== 'string' || !text) return out;
  for (const l of text.split('\n')) {
    const body = l.slice(l.match(MARK)[0].length);
    if (!body.trim()) continue;
    for (const b of bitsOf(body)) if (LETTER.test(b) && b.length <= ASK_MAX) out.push(b);
  }
  return out;
}

// ---------- this page's words ----------

let store = null, ver = 0;           // null: nothing heard (English, or no translation): every lw is the English
// Words that arrived (sessions/CODE/say/LANG): kept with what was heard before, so that a record the remote replaced never blanks
// a line still on screen. Draws again only when something new came.
export function hear(dict) {
  if (!dict || typeof dict !== 'object' || Array.isArray(dict)) return;
  let n = 0;
  for (const k of Object.keys(dict)) {
    const v = dict[k];
    if (typeof v !== 'string' || !v) continue;
    if (store === null) store = {};
    if (store[k] !== v) { store[k] = v; n++; }
  }
  if (n) { ver++; invalidate(); }
}
export function forget() { if (store !== null) { store = null; ver++; } }

const look = (d, bit, as) => { const w = d[wkey(bit)]; return typeof w === 'string' && w ? w : as; };
function lineIn(d, l) {
  const pre = l.match(MARK)[0], body = l.slice(pre.length);
  if (!body.trim()) return l;
  const bits = bitsOf(body);
  if (bits.length === 1) return pre + look(d, bits[0], body);
  return pre + bits.map(b => look(d, b, b)).join(' ');
}
const lwLine = l => lineIn(store, l);
const lwAnswer = en => wordsIn(store[akey(en)])[0] || en;      // a typed answer at its reveal
// A field of a lesson in the words of one language (d: words/UID/LID/LANG), each line by itself as lwText does: the print page's
// lesson in another language (view-print.js). A line with no translation stays as written.
export function textIn(d, s) {
  if (!d || typeof d !== 'object' || typeof s !== 'string' || !s) return s;
  return s.indexOf('\n') < 0 ? lineIn(d, s) : s.split('\n').map(l => lineIn(d, l)).join('\n');
}
// One line of a lesson in this page's language (or as written).
export function lw(s) {
  if (store === null || typeof s !== 'string' || !s) return s;
  return lwLine(s);
}
// A field of several lines (a slide's points): each line by itself, the line breaks and any point mark kept.
export function lwText(s) {
  if (store === null || typeof s !== 'string' || !s) return s;
  return s.indexOf('\n') < 0 ? lwLine(s) : s.split('\n').map(lwLine).join('\n');
}

// For a lesson line inside a small capital label (a Question Board's category above the question): ' lang="en"' when the page is in
// another language and the line shows as written (no translation heard), so that it keeps English capitals (no Turkish dotted I);
// '' when it was translated (it takes the page's language) and always on an English page (one test). `en` is the English line.
const EN = raw(' lang="en"');
export function asWritten(en) {
  if (lang() === 'en' || typeof en !== 'string' || !en) return '';
  return store === null || lw(en) === en ? EN : '';
}

// ---------- what the screens are given ----------

// Every lesson word in what the remote publishes (`pub`), passed through f; gives back a copy (pub itself is never changed). The ONE
// list of what is translated: lesson-say.js walks the same function to know which lines a lesson has and which `pub` needs now.
// A block the teacher marked "Keep this part as written" (asis) is left whole. Ayah and memorise blocks are never touched.
const list = (v, f) => arr(v).map(x => (typeof x === 'string' ? f(x) : x));
const put = (o, k, f) => { if (typeof o[k] === 'string' && o[k]) o[k] = f(o[k]); };
export function mapBlock(b, f) {
  if (!b || typeof b !== 'object' || b.asis || b.type === 'ayah' || b.type === 'memorise') return b;
  const o = Object.assign({}, b);
  switch (b.type) {
    case 'title': put(o, 'title', f); put(o, 'subtitle', f); break;
    case 'slide': put(o, 'heading', f); put(o, 'body', f); put(o, 'caption', f); put(o, 'listen', f); break;
    case 'choice': case 'poll': put(o, 'question', f); o.options = list(b.options, f); break;
    case 'match': put(o, 'question', f); o.left = list(b.left, f); o.right = list(b.right, f); break;
    case 'order': put(o, 'question', f); o.items = list(b.items, f); break;
    case 'guess': put(o, 'question', f); put(o, 'unit', f); break;
    case 'blank': put(o, 'sentence', f); break;
    case 'buzzer': put(o, 'title', f); break;
    case 'board': put(o, 'title', f); o.cats = arr(b.cats).map(c => (c && typeof c === 'object' ? Object.assign({}, c, { name: typeof c.name === 'string' && c.name ? f(c.name) : c.name }) : c)); break;
    default: put(o, 'question', f);      // truefalse, short, cloud, spot, clues, top
  }
  put(o, 'cat', f);      // a Question Board's question carries its category's name
  return o;
}
function mapReveal(r, type, f, fa) {
  if (!r || typeof r !== 'object') return r;
  const o = Object.assign({}, r);
  if (type === 'match' && r.pairs) o.pairs = arr(r.pairs).map(p => (p && typeof p === 'object' ? { a: typeof p.a === 'string' ? f(p.a) : p.a, b: typeof p.b === 'string' ? f(p.b) : p.b } : p));
  if (type === 'order' && r.order) o.order = list(r.order, f);
  if (type === 'top' && r.rows) o.rows = arr(r.rows).map(x => (x && typeof x.text === 'string' && x.text ? Object.assign({}, x, { text: f(x.text) }) : x));
  if (type === 'clues' && r.clues) o.clues = list(r.clues, f);
  if (fa && (type === 'blank' || type === 'clues')) put(o, 'answer', fa);
  if (type === 'guess') put(o, 'unit', f);                            // (never the number)
  return o;
}
// fa, if given, is for the one word that is not a line: the answer of a FILL IN or a CLUE BY CLUE at its reveal.
export function mapPub(p, f, fa) {
  const b = p && p.block;
  if (!b || typeof b !== 'object' || b.asis || b.type === 'ayah' || b.type === 'memorise') return p;
  const o = Object.assign({}, p, { block: mapBlock(b, f) });
  if (p.reveal) o.reveal = mapReveal(p.reveal, b.type, f, fa);
  if (p.clue && typeof p.clue === 'object' && p.clue.list) o.clue = Object.assign({}, p.clue, { list: list(p.clue.list, f) });
  if (p.bz && typeof p.bz === 'object' && (p.bz.q || p.bz.ans)) { o.bz = Object.assign({}, p.bz); put(o.bz, 'q', f); put(o.bz, 'ans', f); }
  return o;
}
// `pub` in this page's language: a copy with every lesson word translated where a translation was heard. The last copy is kept,
// so drawing the page again costs nothing until `pub` or the words change.
let inP = null, inV = -1, outP = null;
export function lwPub(p) {
  if (store === null || !p || typeof p !== 'object') return p;
  if (p !== inP || ver !== inV) { inP = p; inV = ver; outP = mapPub(p, lwText, lwAnswer); }
  return outP;
}

// ---------- listening ----------

// Where the remote puts the words a halaqah needs now, for one language.
export const sayAt = (code, c) => 'sessions/' + code + '/say' + (c ? '/' + c : '');
// Called from a phone's or the big screen's view(): in English it is one test and nothing else. In another language it attaches ONE
// listener (in the page's own scope, so leave() closes it) to that language's record, and moves it when the language changes.
let on = 'en', at = '';
export function sayFollow(sc, code) {
  const c = lang();
  if (c === on && (c === 'en' || code === at)) return;
  forget(); on = c; at = code;
  sc.watch('say', c === 'en' || WORD_LANGS.indexOf(c) < 0 ? null : sayAt(code, c), v => { if (on === c && at === code) hear(v); });
}
// On leave (after the scope is cleared): nothing heard is kept for the next page.
export function sayLeave() { forget(); on = 'en'; at = ''; inP = outP = null; }
