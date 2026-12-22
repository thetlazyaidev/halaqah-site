// The kinds of block a lesson is made of, and the rules for each: what a new one looks
// like, what teams are allowed to see, and how answers are marked.
import { arr, rid } from './ui.js';
import { newBuzzer, buzzSummary, buzzProblems, buzzPublic } from './buzzer.js';
import { cleanClues, shareAt, seenBy } from './clues.js';
import { cleanSpot, inside, spotMarks } from './spot.js';
import { cleanAt } from './slide-pic.js';
import { wkey, akey, wordsIn } from './lesson-words.js';
import { tl, tln } from './i18n-lead.js';

export const TYPES = {
  title:     { label: 'Title', hint: 'Open the lesson or a new section', icon: 'book' },
  slide:     { label: 'Slide', hint: 'A heading with points, a picture, or both', icon: 'image' },
  ayah:      { label: 'Ayah or hadith', hint: 'Arabic, translation and reference', icon: 'book' },
  choice:    { label: 'Multiple choice', hint: 'Teams agree on one answer', icon: 'grid' },
  truefalse: { label: 'True or false', hint: 'A quick check after a point', icon: 'check' },
  blank:     { label: 'Fill in the blank', hint: 'Teams type the missing word', icon: 'pen' },
  match:     { label: 'Matching', hint: 'Teams pair up two lists', icon: 'link' },
  order:     { label: 'Put in order', hint: 'Teams arrange items in the right order', icon: 'sort' },
  guess:     { label: 'Closest guess', hint: 'A number question; the nearest team scores', icon: 'target' },
  short:     { label: 'Short answer', hint: 'Teams write a sentence; you choose which to show', icon: 'chat' },
  poll:      { label: 'Poll', hint: 'Pick a side; there is no right answer', icon: 'users' },
  top:       { label: 'Top Answers', hint: 'Teams guess the answers hidden on the board; you reveal them one by one', icon: 'trophy' },
  board:     { label: 'Question Board', hint: 'Categories and points; teams take turns to pick for full points, the others answer for half', icon: 'board' },
  cloud:     { label: 'Word cloud', hint: 'Teams send a few words; you choose which go on the big screen', icon: 'chat' },
  memorise:  { label: 'Memorise', hint: 'Learn a line by heart: hide more words each time the room recites it', icon: 'eye' },
  clues:     { label: 'Clue by clue', hint: 'Who am I? One clue at a time; the earlier a team knows it, the more it gets', icon: 'clue' },
  spot:      { label: 'Find it on the picture', hint: 'A map or photo: teams tap the place, and the closest one scores', icon: 'target' },
  buzzer:    { label: 'Buzzer round', hint: 'You read a question aloud; the first team to buzz on its phone answers', icon: 'buzz' },
};
// The kinds' names and hints as a teacher reads them, in the teacher's language (TYPES keeps the English, which the big screen
// and the class pages use). Each sentence is written out here so that tools/lang-check.js finds it.
export function typeLabel(type) {
  switch (type) {
    case 'title': return tl('Title');
    case 'slide': return tl('Slide');
    case 'ayah': return tl('Ayah or hadith');
    case 'choice': return tl('Multiple choice');
    case 'truefalse': return tl('True or false');
    case 'blank': return tl('Fill in the blank');
    case 'match': return tl('Matching');
    case 'order': return tl('Put in order');
    case 'guess': return tl('Closest guess');
    case 'short': return tl('Short answer');
    case 'poll': return tl('Poll');
    case 'top': return tl('Top Answers');
    case 'board': return tl('Question Board');
    case 'cloud': return tl('Word cloud');
    case 'memorise': return tl('Memorise');
    case 'clues': return tl('Clue by clue');
    case 'spot': return tl('Find it on the picture');
    case 'buzzer': return tl('Buzzer round');
    default: return TYPES[type] ? TYPES[type].label : String(type || '');
  }
}
export function typeHint(type) {
  switch (type) {
    case 'title': return tl('Open the lesson or a new section');
    case 'slide': return tl('A heading with points, a picture, or both');
    case 'ayah': return tl('Arabic, translation and reference');
    case 'choice': return tl('Teams agree on one answer');
    case 'truefalse': return tl('A quick check after a point');
    case 'blank': return tl('Teams type the missing word');
    case 'match': return tl('Teams pair up two lists');
    case 'order': return tl('Teams arrange items in the right order');
    case 'guess': return tl('A number question; the nearest team scores');
    case 'short': return tl('Teams write a sentence; you choose which to show');
    case 'poll': return tl('Pick a side; there is no right answer');
    case 'top': return tl('Teams guess the answers hidden on the board; you reveal them one by one');
    case 'board': return tl('Categories and points; teams take turns to pick for full points, the others answer for half');
    case 'cloud': return tl('Teams send a few words; you choose which go on the big screen');
    case 'memorise': return tl('Learn a line by heart: hide more words each time the room recites it');
    case 'clues': return tl('Who am I? One clue at a time; the earlier a team knows it, the more it gets');
    case 'spot': return tl('A map or photo: teams tap the place, and the closest one scores');
    case 'buzzer': return tl('You read a question aloud; the first team to buzz on its phone answers');
    default: return TYPES[type] ? TYPES[type].hint : '';
  }
}
export const SPEAK = ['title', 'slide', 'ayah'];
export const PLAY = ['choice', 'truefalse', 'blank', 'match', 'order', 'guess', 'short', 'poll'];
export const GAMES = ['top', 'board'];
export const TILE_TYPES = ['choice', 'truefalse', 'blank'];
// how many answers a FILL IN or CLUE BY CLUE accepts (clues.js)
export { ACCEPT_MAX } from './clues.js';
const MARKED = ['choice', 'truefalse', 'blank', 'match', 'order', 'guess', 'clues', 'spot'];
SPEAK.push('memorise'); PLAY.push('cloud'); // Memorise is spoken by the room; a Word cloud is played on the phones
GAMES.push('clues', 'spot', 'buzzer'); // Clue by clue (clues.js), Find it on the picture (spot.js) and the Buzzer round (buzzer.js)

export const isActivity = b => !!b && (PLAY.includes(b.type) || b.type === 'top' || b.type === 'clues' || b.type === 'spot');
export const isGraded = b => !!b && MARKED.includes(b.type);

// Matching pairs and ordered items that are filled in.
export const cleanPairs = b => arr(b.pairs).map(p => ({ a: String(p && p.a != null ? p.a : '').trim(), b: String(p && p.b != null ? p.b : '').trim() })).filter(p => p.a && p.b);
export const cleanItems = b => arr(b.items).map(t => String((t == null ? '' : t)).trim()).filter(Boolean);

// A fixed mix-up of n things for one block: the same on every screen, never the right order.
export function shuffled(n, seed) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => { h = (h + 0x6D2B79F5) | 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const p = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  if (n > 1 && p.every((x, i) => x === i)) p.push(p.shift());
  return p; // p[k] is which original item sits at position k
}

export const newTile = (points, type = 'choice') => ({ ...newBlock(type), points });
export const newCat = () => ({ name: '', tiles: [100, 200, 300].map(p => newTile(p)) });
export const newTopAnswer = points => ({ text: '', alts: '', points });

// On a Question Board, the tile that is open (with the board's timing); otherwise the block itself.
export function playing(b, tileId) {
  if (!b || b.type !== 'board') return b || null;
  for (const c of arr(b.cats)) for (const t of arr(c.tiles)) if (t && t.id === tileId) return { ...t, discuss: b.discuss, seconds: b.seconds, cat: c.name || '', ...(b.asis ? { asis: true } : {}) };
  return null;
}

// The teacher's choice for the time of new questions (Settings): shorter, usual or longer.
let pace = 1, worth = 1;
export const setWorth = p => { worth = p >= 10 && p <= 500 ? p / 100 : 1; };      // and for their points (100 is the usual)
export const setPace = p => { pace = p === 'quick' ? 0.7 : p === 'calm' ? 1.5 : 1; };
export function newBlock(type) {
  const b = freshBlock(type);
  if (pace !== 1) for (const k of ['discuss', 'seconds']) if (b[k] > 0) b[k] = Math.max(5, Math.round((b[k] * pace) / 5) * 5);
  if (worth !== 1 && b.points > 0) b.points = Math.max(5, Math.round((b.points * worth) / 5) * 5);
  return b;
}
function freshBlock(type) {
  const base = { id: 'b' + rid(), type, notes: '' };
  switch (type) {
    case 'top': return { ...base, question: '', answers: [newTopAnswer(30), newTopAnswer(20), newTopAnswer(10)], guesses: 3, discuss: 30, seconds: 90 };
    case 'board': return { ...base, title: 'Question Board', cats: [newCat(), newCat(), newCat()], discuss: 10, seconds: 30 };
    case 'title': return { ...base, title: '', subtitle: '' };
    case 'slide': return { ...base, heading: '', body: '', image: '', caption: '', listen: '' };
    case 'ayah': return { ...base, kind: 'ayah', arabic: '', translation: '', reference: '', listen: '' };
    case 'choice': return { ...base, question: '', options: ['', '', '', ''], correct: 0, discuss: 15, seconds: 30, points: 100 };
    case 'truefalse': return { ...base, question: '', correct: true, discuss: 10, seconds: 20, points: 100 };
    case 'blank': return { ...base, sentence: '', answers: [''], discuss: 15, seconds: 45, points: 100 };
    case 'match': return { ...base, question: '', pairs: [1, 2, 3, 4].map(() => ({ a: '', b: '' })), discuss: 20, seconds: 60, points: 100 };
    case 'order': return { ...base, question: '', items: ['', '', '', ''], discuss: 20, seconds: 60, points: 100 };
    case 'guess': return { ...base, question: '', answer: '', unit: '', discuss: 15, seconds: 30, points: 100 };
    case 'short': return { ...base, question: '', discuss: 20, seconds: 90, points: 50 };
    case 'poll': return { ...base, question: '', options: ['', ''], discuss: 10, seconds: 30 };
    case 'cloud': return { ...base, question: '', discuss: 10, seconds: 60, points: 0 };
    case 'memorise': return { ...base, text: '', reference: '', translation: '', listen: '' };
    case 'spot': return { ...base, question: '', image: '', spot: null, discuss: 10, seconds: 45, points: 150 };
    case 'clues': return { ...base, question: 'Who am I?', clues: ['', '', '', ''], answers: [''], discuss: 0, seconds: 0, points: 300 };
    case 'buzzer': return newBuzzer(base);
    default: return base;
  }
}

// A block as the database gives it back, with every list whole again.
const listOf = v => (Array.isArray(v) ? v.map(x => (x == null ? '' : x)) : v && typeof v === 'object' ? Object.values(v) : []);

export function fixBlock(b) {
  const d = newBlock(b.type), out = { ...d, ...b };
  if (b.type === 'top') { out.answers = listOf(b.answers).filter(a => a && typeof a === 'object'); if (!out.answers.length) out.answers = d.answers; return out; }
  if (b.type === 'board') { out.cats = listOf(b.cats).filter(c => c && typeof c === 'object').map(c => ({ name: c.name || '', tiles: listOf(c.tiles).filter(t => t && t.type).map(fixBlock) })); return out; }
  if ('options' in d) out.options = listOf(b.options);
  if ('answers' in d) { out.answers = listOf(b.answers); if (!out.answers.length) out.answers = ['']; }
  if ('clues' in d) { out.clues = listOf(b.clues).map(String); if (!out.clues.length) out.clues = ['']; }
  if ('pairs' in d) { out.pairs = listOf(b.pairs).filter(p => p && typeof p === 'object').map(p => ({ a: p.a || '', b: p.b || '' })); while (out.pairs.length < 2) out.pairs.push({ a: '', b: '' }); }
  if ('items' in d) { out.items = listOf(b.items).map(String); while (out.items.length < 3) out.items.push(''); }
  return out;
}

// Answers that have text, each remembering its position in the editor.
export const cleanOptions = b => arr(b.options).map((text, i) => ({ text: String((text == null ? '' : text)).trim(), i })).filter(o => o.text);
const correctPos = b => cleanOptions(b).findIndex(o => o.i === (b.correct | 0));

const firstLine = s => String(s || '').split('\n').map(l => l.trim()).find(Boolean) || '';

export function summary(b) {
  switch (b.type) {
    case 'title': return b.title || '';
    case 'slide': return b.heading || firstLine(b.body) || (b.image ? tl('Picture') : '');
    case 'ayah': return b.reference || firstLine(b.translation) || firstLine(b.arabic);
    case 'blank': return b.sentence || '';
    case 'board': return b.title || '';
    case 'memorise': return b.reference || firstLine(b.text);
    case 'clues': return [b.question, cleanClues(b)[0]].map(x => String(x || '').trim()).filter(Boolean).join(' ');
    case 'buzzer': return buzzSummary(b);
    default: return b.question || '';
  }
}

// The right answer in words. Only ever shown to the leader.
export function answerKey(b) {
  if (b.type === 'choice') { const o = cleanOptions(b).find(x => x.i === (b.correct | 0)); return o ? o.text : ''; }
  if (b.type === 'truefalse') return b.correct ? tl('True') : tl('False');
  if (b.type === 'blank' || b.type === 'clues') return arr(b.answers).filter(a => String(a).trim()).join(' / ');
  if (b.type === 'match') return cleanPairs(b).map(x => `${x.a} → ${x.b}`).join(' · ');
  if (b.type === 'order') return cleanItems(b).map((t, i) => `${i + 1}. ${t}`).join('  ');
  if (b.type === 'spot') return tl('The marked place');
  if (b.type === 'guess') return `${b.answer}${b.unit ? ' ' + b.unit : ''}`;
  return '';
}

// The answers on a Top Answers board that have text.
export const topAnswers = b => arr(b.answers).filter(a => a && String((a.text == null ? '' : a.text)).trim());
export const altsOf = a => String((a && a.alts) || '').split(/[,\u060C]/).map(x => x.trim()).filter(Boolean);      // its "also accept" words
const accepted = a => [a.text, ...altsOf(a), ...inOthers(a.text, true)];
// The first answer a FILL IN or CLUE BY CLUE accepts: the one the reveal shows, and what its other languages are kept under.
export const firstAnswer = b => arr(b.answers).map(a => String(a == null ? '' : a).trim()).find(Boolean) || '';

// The same answers in other languages (lesson-words.js akey): W = { LANG: { KEY: text } }, the kept words of the lesson
// being marked, or null. Set by the remote (view-remote.js startSay) and, for the results, by history.js. They are never put into the
// lesson, so nothing here can be saved with it. With none, marking is as it always was. Gives back what was set before.
let others = null;
export function alsoAccept(W) { const was = others; others = W && typeof W === 'object' && Object.keys(W).length ? W : null; return was; }
// line: the answer is also a line on the board (TOP ANSWERS), so its translation there counts too.
function inOthers(first, line) {
  if (!others) return [];
  const k = akey(first), l = line ? wkey(first) : '', out = [];
  if (k) for (const c of Object.keys(others)) { const d = others[c] || {}; out.push(...wordsIn(d[k])); if (l && typeof d[l] === 'string') out.push(d[l]); }
  return out;
}

// Which answers on the board a team found. guesses: their guesses, one per line.
// over: the leader's own decisions for this team, { answerIndex: true | false }.
// A word goes to the answer it is exactly (lazy typing put aside); only when it is none of them does a small spelling slip count, so
// that of two answers that look alike each gets its own.
export function topFound(b, guesses, over) {
  const lists = topAnswers(b).map(accepted), found = new Set();
  for (const g of String((guesses == null ? '' : guesses)).split('\n')) {
    const w = typedAs(g);
    if (!w) continue;
    const its = lists.map((list, k) => (list.some(a => exactly(w, a)) ? k : -1)).filter(k => k >= 0);      // the answers it is exactly
    const i = its.length ? its.find(k => !found.has(k)) : lists.findIndex((list, k) => !found.has(k) && list.some(a => nearly(w, a)));
    if (i >= 0) found.add(i);
  }
  for (const [i, on] of Object.entries(over || {})) { if (on === true) found.add(+i); else if (on === false) found.delete(+i); }
  return found;
}

// What is still missing before a block is ready to use.
export function problems(b) {
  const p = [], has = v => !!String((v == null ? '' : v)).trim();
  switch (b.type) {
    case 'title': if (!has(b.title)) p.push(tl('Add a title.')); break;
    case 'slide': if (!has(b.heading) && !has(b.body) && !b.image) p.push(tl('This slide is empty.')); break;
    case 'ayah': if (!has(b.arabic) && !has(b.translation)) p.push(tl('Paste the Arabic text or a translation.')); break;
    case 'choice':
      if (!has(b.question)) p.push(tl('Add the question.'));
      if (cleanOptions(b).length < 2) p.push(tl('Add at least two answers.'));
      else if (correctPos(b) < 0) p.push(tl('Mark which answer is correct.'));
      break;
    case 'poll':
      if (!has(b.question)) p.push(tl('Add the question.'));
      if (cleanOptions(b).length < 2) p.push(tl('Add at least two choices.'));
      break;
    case 'truefalse': if (!has(b.question)) p.push(tl('Add the statement.')); break;
    case 'blank':
      if (!has(b.sentence)) p.push(tl('Add the sentence.'));
      else if (!/_{2,}/.test(b.sentence)) p.push(tl('Put ___ where the missing word goes.'));
      if (!arr(b.answers).some(has)) p.push(tl('Add the answer you will accept.'));
      break;
    case 'short': if (!has(b.question)) p.push(tl('Add the question.')); break;
    case 'cloud': if (!has(b.question)) p.push(tl('Add the question, for example: One word for how patience feels.')); break;
    case 'memorise': if (!has(b.text)) p.push(tl('Paste the words to learn by heart.')); break;
    case 'clues':
      if (!has(b.question)) p.push(tl('Add the question, for example: Who am I?'));
      if (cleanClues(b).length < 2) p.push(tl('Add at least two clues, the hardest first.'));
      if (!arr(b.answers).some(has)) p.push(tl('Add the answer you will accept.'));
      break;
    case 'buzzer': p.push(...buzzProblems(b)); break;
    case 'match':
      if (!has(b.question)) p.push(tl('Add the instruction, for example: Match each prophet to his book.'));
      if (cleanPairs(b).length < 2) p.push(tl('Add at least two pairs, with both sides filled in.'));
      break;
    case 'order':
      if (!has(b.question)) p.push(tl('Add the question.'));
      if (cleanItems(b).length < 3) p.push(tl('Add at least three items, in the right order.'));
      break;
    case 'spot':
      if (!has(b.question)) p.push(tl('Add the question.'));
      if (!b.image) p.push(tl('Add the picture.')); else if (!cleanSpot(b.spot)) p.push(tl('Tap the right place on the picture.'));
      break;
    case 'guess':
      if (!has(b.question)) p.push(tl('Add the question.'));
      if (!has(b.answer) || !Number.isFinite(+b.answer)) p.push(tl('Add the right number.'));
      break;
    case 'top':
      if (!has(b.question)) p.push(tl('Add the question.'));
      if (topAnswers(b).length < 2) p.push(tl('Add at least two answers for the board.'));
      break;
    case 'board': {
      const cats = arr(b.cats), tiles = cats.flatMap(c => arr(c.tiles));
      if (!tiles.length) p.push(tl('Add a category with at least one question.'));
      else {
        if (cats.some(c => !has(c.name))) p.push(tl('Name every category.'));
        const unfinished = tiles.filter(t => problems(t).length).length;
        if (unfinished) p.push(tln(unfinished, '{n} of the {all} questions is not finished.', '{n} of the {all} questions are not finished.', { all: tiles.length }));
      }
      break;
    }
  }
  return p;
}

// The sentence either side of the blank.
export function blankParts(sentence) {
  const s = String(sentence || ''), m = s.match(/_{2,}/);
  return m ? [s.slice(0, m.index), s.slice(m.index + m[0].length)] : [s + ' ', ''];
}

// The copy of a block that phones and the big screen receive. It never includes the
// correct answer or your private notes.
export function publicBlock(b) {
  const p = { id: b.id, type: b.type };
  switch (b.type) {
    case 'title': p.title = b.title || ''; p.subtitle = b.subtitle || ''; break;
    case 'slide': Object.assign(p, { heading: b.heading || '', body: b.body || '', image: b.image || '', caption: b.caption || '', listen: b.listen || '' }); if (b.image && cleanAt(b.at)) p.at = cleanAt(b.at); break;
    case 'ayah': Object.assign(p, { kind: b.kind || 'ayah', arabic: b.arabic || '', translation: b.translation || '', reference: b.reference || '', listen: b.listen || '' }); break;
    case 'choice': case 'poll': p.question = b.question || ''; p.options = cleanOptions(b).map(o => o.text); break;
    case 'truefalse': case 'short': p.question = b.question || ''; break;
    case 'blank': p.sentence = b.sentence || ''; break;
    case 'match': { // the right-hand side goes out mixed up
      const ps = cleanPairs(b), mix = shuffled(ps.length, b.id);
      p.question = b.question || ''; p.left = ps.map(x => x.a); p.right = mix.map(k => ps[k].b);
      break;
    }
    case 'order': { const it = cleanItems(b), mix = shuffled(it.length, b.id); p.question = b.question || ''; p.items = mix.map(k => it[k]); break; }
    case 'spot': p.question = b.question || ''; p.image = b.image || ''; break;      // never the place itself
    case 'guess': p.question = b.question || ''; p.unit = b.unit || ''; break;
    case 'cloud': p.question = b.question || ''; break;
    case 'clues': p.question = b.question || ''; p.n = cleanClues(b).length; break; // the clues themselves come one by one (pub.clue)
    case 'memorise': Object.assign(p, { text: b.text || '', reference: b.reference || '', translation: b.translation || '', listen: b.listen || '' }); break;
    case 'buzzer': Object.assign(p, buzzPublic(b)); break; // its name and how many questions: never the questions or answers
    case 'top': p.question = b.question || ''; p.n = topAnswers(b).length; p.guesses = Math.max(1, Math.min(8, +b.guesses || p.n)); if (b.turns) p.turns = true; break;
    case 'board':
      p.title = b.title || 'Question Board';
      p.cats = arr(b.cats).map(c => ({ name: c.name || '', tiles: arr(c.tiles).map(t => ({ id: t.id, points: +t.points || 0 })) }));
      break;
  }
  if (b.cat) p.cat = b.cat; // a Question Board tile carries its category's name
  if (b.asis === true) p.asis = true; // "Keep this part as written": its words are never translated on the screens (lesson-words.js)
  return p;
}

// ---------- marking ----------

// "Lazy" typing: the same word typed with fewer or simpler signs is one word here, on both
// sides (what a team typed and what counts). Two different letters that only sit near each other on a keyboard (پ and ب, ٹ and ت)
// are not made the same: the small slack of matchAny is for those. What counts only one way round is in matchAny too.
// lettersOf: capitals, accents, marks and letter forms put aside; the words and the articles are all still there.
// The signs of respect ﷺ and ﷻ beside a name are no part of the answer; NFKD would spell them out in Arabic letters. Alone they stay.
// (Those of the companions and the prophets, U+FD40 to U+FD4F, and the small marks above a name are no letters: they go below.)
const SIGNS = /[\uFDFA\uFDFB]/, noSigns = s => { const t = s.replace(/[\uFDFA\uFDFB]/g, ' '); return /[\p{L}\p{N}]/u.test(t) ? t : s; };
export function lettersOf(s) {
  const v = String((s == null ? '' : s));
  return (SIGNS.test(v) ? noSigns(v) : v).toLowerCase()
    // Marks that are never typed on purpose go first: zero-width joiners and non-joiners (Persian, Pashto, Urdu, Bengali, Hindi type
    // them inside a word: it stays one word), the invisible direction marks and isolates, a soft hyphen (C5).
    .replace(/[\u00AD\u200B-\u200F\u2060\u2066-\u2069\uFEFF]/g, '')
    // Letters that NFKD leaves whole: đ is d (Bosnian), œ and æ are oe and ae (French), ß is ss.
    .replace(/\u0111/g, 'd').replace(/\u0153/g, 'oe').replace(/\u00E6/g, 'ae').replace(/\u00DF/g, 'ss')
    // The other signs people type for an apostrophe: ` ´ ′ ‛ and the wide one (NFKD would turn ´ into a space).
    .replace(/[\u0060\u00B4\u2032\u201B\uFF07]/g, "'")
    .normalize('NFKD')
    // The half rings and raised commas of scholarly spelling (ʿUmar, Qurʾān; ʻ ʼ ʽ ˀ ˁ) are letters to \p{L}, and nobody types them.
    .replace(/[\u02B9-\u02C1]/g, '')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
    // Arabic written in different ways counts as the same: NFKD has already taken the hamza off
    // أ إ آ ؤ ئ; here ٱ is alif, ة is ha, ى is ya, a lone hamza goes, and Arabic digits are digits.
    .replace(/\u0671/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064A').replace(/\u0621/g, '')
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x660)).replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x6F0))
    // Urdu and Persian forms of a letter count as the Arabic one (C5): ک is ك; ی and ے are ي; ہ ھ ۃ are ه (ۂ ۓ lost
    // their hamza in NFKD). Turkish: dotless ı is i (İ is already i: lower case gives i and a dot that the line above takes off).
    // Somali and English: an apostrophe inside a word goes, so "la'aan", "la’aan" and "laaan" are one word.
    .replace(/\u06A9/g, '\u0643').replace(/[\u06CC\u06D2]/g, '\u064A').replace(/[\u06C1\u06BE\u06C2\u06C3]/g, '\u0647').replace(/\u0131/g, 'i')
    // Urdu: ں (noon ghunna) is ن.
    .replace(/\u06BA/g, '\u0646')
    // Pashto (C5), for phones with a Persian, Urdu or Arabic keyboard: ې and ۍ are ي (ئ lost its hamza above); ګ is گ;
    // ڼ is ن; ټ ډ ړ are Urdu's ٹ ڈ ڑ; ږ is ژ; ښ is ش. Persian ۀ (NFKD leaves the letter ە) is ه.
    .replace(/\u06D5/g, '\u0647').replace(/[\u06D0\u06CD]/g, '\u064A').replace(/\u06AB/g, '\u06AF').replace(/\u06BC/g, '\u0646').replace(/\u067C/g, '\u0679')
    .replace(/\u0689/g, '\u0688').replace(/\u0693/g, '\u0691').replace(/\u0696/g, '\u0698').replace(/\u069A/g, '\u0634')
    // Hindi: a letter with a nukta (फ़ ज़ क़ ख़ ग़ ड़ ढ़, also written as the letter and a nukta; NFKD splits the first kind) is the
    // letter without it. Bengali keeps its nukta (য় ড় ঢ়: NFKD makes both ways of writing them the same). Devanagari and Bengali digits are digits.
    .replace(/\u093C/g, '').replace(/[\u0966-\u096F]/g, d => String(d.charCodeAt(0) - 0x966)).replace(/[\u09E6-\u09EF]/g, d => String(d.charCodeAt(0) - 0x9E6))
    // Hindi: ँ is ं (माँ, मां), and half a nasal letter before a letter of its own group is ं (हिन्दी, हिंदी; जन्म keeps its न).
    // Bengali: ঙ is ং (রঙ, রং; অঙ্ক, অংক), ৎ is ত্. Both: the visarga goes (दुःख, दुख; দুঃখ, দুখ).
    .replace(/\u0901/g, '\u0902').replace(/\u0919\u094D(?=[\u0915-\u0918])|\u091E\u094D(?=[\u091A-\u091D])|\u0923\u094D(?=[\u091F-\u0922])|\u0928\u094D(?=[\u0924-\u0927])|\u092E\u094D(?=[\u092A-\u092D])/g, '\u0902')
    .replace(/\u0999\u09CD?/g, '\u0982').replace(/\u09CE/g, '\u09A4\u09CD').replace(/[\u0903\u0983]/g, '')
    .replace(/(\p{L})['\u2018\u2019\u02BC]+(?=\p{L})/gu, '$1')
    // What is not a letter, a number or a mark is a space. The vowel signs, viramas, anusvara and chandrabindu of Hindi and Bengali
    // are marks and stay part of the word (earlier they became spaces: "উমরা" was "উমর", a word was its consonants only); any
    // other mark left over (from another alphabet) goes.
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').replace(/(?![\u0900-\u09FF])\p{M}/gu, '').trim();
}

export function normText(s) {
  const t = lettersOf(s);
  // An article is a whole word between spaces (not \b, which knows only a to z and could bite into a word of another alphabet).
  const stripped = t.replace(/(^| )(the|a|an|al|el|as|ar|at|ad|az|ash)(?= |$)/g, ' ')
    .replace(/(^| )\u0627\u0644(?=[^ ]{2})/g, '$1')                          // the Arabic "al-" (الصبر = صبر)
    .replace(/\s+/g, ' ').trim();
  return stripped || t;
}

function distance(a, b) {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

// The ways one answer may be written, without spaces: as normText reads it, with its article ("alquran" is "Al-Qur'an"), and with
// dj for đ ("djak" is "đak", as Bosnian is often typed).
function waysOf(s) {
  const v = String((s == null ? '' : s)), out = [normText(v), lettersOf(v)];
  if (/[\u0110\u0111]/.test(v)) out.push(normText(v.replace(/[\u0110\u0111]/g, 'dj')));
  if (SIGNS.test(v)) out.push(normText(v.normalize('NFKD')));      // (or with the sign written out in words)
  return out.map(w => w.replace(/ /g, '')).filter(Boolean);
}

// A typed answer counts if it matches an accepted answer, ignoring capitals, accents,
// "the"/"al-" and small spelling slips in longer words.
export function matchAny(value, answers) {
  const w = typedAs(value);
  return !!w && arr(answers).some(a => exactly(w, a) || nearly(w, a));
}
// What was typed, made ready once for all the answers it is held against (null: nothing in it).
function typedAs(value) {
  const x = normText(value);
  if (!x) return null;
  // Indonesian: "anak2" is how "anak-anak" is typed in a hurry.
  return { x, ways: waysOf(value).concat(waysOf(String(value).replace(/(\p{L}{2,})[2\u00B2](?!\p{N})/gu, '$1 $1'))) };
}
// An answer made ready: kept, because the remote marks again at every draw, and with many languages a question has many answers.
const readied = new Map();
function ready(a) {
  const s = String(a == null ? '' : a);
  let r = readied.get(s);
  if (!r) { if (readied.size > 4000) readied.clear(); r = { y: normText(s), ways: waysOf(s) }; readied.set(s, r); }
  return r;
}
const exactly = (w, a) => { const r = ready(a); return !!r.y && r.ways.some(k => w.ways.includes(k)); };
function nearly(w, a) {
  const { y, ways } = ready(a);
  if (!y) return false;
  // Bengali: the chandrabindu may be left out (চাদ for চাঁদ), but not put in: that is another word (কাদা mud, কাঁদা to cry).
  if (ways.some(k => w.ways.includes(k.replace(/\u0981/g, '')))) return true;
  if (/^\d+$/.test(y)) return false;
  const slack = y.length >= 9 ? 2 : y.length >= 5 ? 1 : 0;
  return Math.abs(w.x.length - y.length) <= slack && distance(w.x, y) <= slack;
}

// true / false for marked blocks, null where there is no right answer.
export function grade(b, v) {
  switch (b.type) {
    case 'choice': return v === correctPos(b);
    case 'truefalse': return v === !!b.correct;
    case 'blank': case 'clues': return matchAny(v, arr(b.answers).concat(inOthers(firstAnswer(b))));
    case 'match': case 'order': { const [n, of] = placed(b, v); return of > 0 && n === of; }
    case 'spot': return inside(b, v) || null; // outside the circle it depends on the other teams
    default: return null; // closest guess can only be marked against the other teams
  }
}

// Matching and ordering: how many a team got right, out of how many. Their answer is the
// positions they chose (in the mixed-up list they were shown), in order, with commas between.
export function placed(b, v) {
  const want = b.type === 'match' ? cleanPairs(b).map(p => p.b) : cleanItems(b), of = want.length, mix = shuffled(of, b.id);
  const picks = String((v == null ? '' : v)).split(',').map(x => (x.trim() === '' ? -1 : +x));
  let n = 0;
  for (let k = 0; k < of; k++) { const got = want[mix[picks[k]]]; if (got != null && normText(got) === normText(want[k])) n++; } // by words, so two items that read the same both count
  return [n, of];
}

// Marks every team's answer to a marked block: { team: { ok, part, n?, of?, off? } }.
// part is the share of the points earned: 1 or 0, or in between for matching and ordering.
// times (Clue by clue only): when each clue was shown, which says how much an answer is worth.
export function markAll(b, answers, times) {
  const out = {}, all = Object.entries(answers || {});
  if (b.type === 'spot') return spotMarks(b, all);
  if (b.type === 'guess') { // the nearest team (or teams, on a tie) wins
    const far = v => (typeof v === 'number' && Number.isFinite(v) ? Math.abs(v - (+b.answer || 0)) : Infinity);
    const best = Math.min(...all.map(([, a]) => far(a && a.v)));
    for (const [team, a] of all) { const d = far(a && a.v), ok = Number.isFinite(d) && d === best; out[team] = { ok, part: ok ? 1 : 0, off: Number.isFinite(d) ? d : null }; }
    return out;
  }
  for (const [team, a] of all) {
    if (b.type === 'match' || b.type === 'order') { const [n, of] = placed(b, a && a.v); out[team] = { ok: of > 0 && n === of, part: of ? n / of : 0, n, of }; }
    else if (b.type === 'clues') { const ok = !!grade(b, a && a.v), k = +(a && a.k) || seenBy(times, a && a.at), share = shareAt(cleanClues(b).length, k); out[team] = { ok, part: ok ? share : 0, share, k }; }
    else { const ok = !!grade(b, a && a.v); out[team] = { ok, part: ok ? 1 : 0 }; }
  }
  return out;
}

// What the big screen shows when you reveal.
export function revealOf(b, answers) {
  const vals = Object.values(answers || {}).map(a => a && a.v);
  switch (b.type) {
    case 'choice': case 'poll': {
      const n = cleanOptions(b).length, counts = Array.from({ length: n }, (_, i) => vals.filter(v => v === i).length);
      return b.type === 'choice' ? { counts, correct: correctPos(b) } : { counts };
    }
    case 'truefalse': return { counts: [vals.filter(v => v === true).length, vals.filter(v => v === false).length], correct: b.correct ? 0 : 1 };
    case 'blank': return { answer: firstAnswer(b) };
    case 'clues': return { answer: firstAnswer(b), clues: cleanClues(b) };
    case 'match': return { pairs: cleanPairs(b).map(p => ({ a: p.a, b: p.b })) };
    case 'order': return { order: cleanItems(b) };
    case 'guess': return { answer: +b.answer || 0, unit: b.unit || '' };
    case 'spot': return { spot: cleanSpot(b.spot) };
    default: return { done: true };
  }
}

// Points for a block. With "later questions are worth more" on, each marked question
// is worth 10% more than the one before (or lesson.rise %), so trailing teams stay in it.
export const riseOf = lesson => (lesson && lesson.rise > 0 && lesson.rise <= 50 ? +lesson.rise : 10);
export function worthOf(lesson, idx) {
  const blocks = arr(lesson.blocks), b = blocks[idx], base = +(b && b.points) || 0;
  if (!base || !isGraded(b) || lesson.rising === false) return base;
  let k = 0;
  for (let i = 0; i < idx; i++) if (isGraded(blocks[i]) && +blocks[i].points) k++;
  return Math.round((base * (1 + (riseOf(lesson) / 100) * k)) / 5) * 5;
}

export const optionTexts = b => (b.type === 'truefalse' ? ['True', 'False'] : arr(b.options).map(String));
// Which colour and shape an answer wears. True is blue and False is red, so that
// neither one looks like "the right one" before the reveal.
export const optLook = (b, i) => (b.type === 'truefalse' ? [1, 0][i] : i);
