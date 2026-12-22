// A lesson's words in other languages: the teacher's side (PLAN.md C4, design; the phones' side and the idea are in
// lesson-words.js). Loaded only when it is needed: by the remote when a screen language is on, and by the dashboard's "Translate this
// lesson" sheet (say-sheet.js). Nothing here sends anything anywhere: the teacher carries the request to an AI chat and the reply back
// by hand.
//   linesOf(lesson)          every line a translation is kept for, in the lesson's order, each once: [{ k, en }]; after the lines of a
//                            question the answers teams type for it: { k, en, ans: true, q, also, near }
//   partsOf(lesson)          the same lines grouped by part: [{ id, type, lines }] (id '' for the lesson's name)
//   sumOf(lesson)            one short stamp over all of them: lessons/UID/LID/said/LANG keeps it when every line has that language, and
//                            PART when only some have it: a lesson with any stamp takes its words along in a copy,
//                            a backup and a rehearsal
//   missing(lines, W, langs) the lines still without a translation in at least one of the languages
//   requestText / readReply / checkReply / saveReply      the round trip
//   saveLine                 one line or answer in one language, changed by hand (with the checks of a reply) or taken away
//   sayOf(pub, W, title) / sayer(code, W, title)          what the remote writes to sessions/CODE/say while a halaqah runs
// The request and the language names in it stay in English (the AI chat reads them); only why a line of the reply was not kept is
// shown on screen (say-sheet.js), through t().
// words: lead
import { arr } from './ui.js';
import { t } from './i18n.js';
import { db } from './db.js';
import { publicBlock, revealOf, topAnswers, altsOf, normText, matchAny } from './blocks.js';
import { cleanClues } from './clues.js';
import { buzzQuestions } from './buzzer.js';
import { lessonAt, wordsAt, wordsInAt, saidAt } from './lessons.js';
import { wkey, akey, wordsIn, textLines, mapPub, sayAt, LINE_MAX, ASK_MAX, WORD_LANGS } from './lesson-words.js';

// The languages, as the request names them (English) and as their own speakers write their names (a reply may use either).
export const LANG_NAMES = { ar: 'Arabic', ur: 'Urdu', tr: 'Turkish', so: 'Somali', fr: 'French', bn: 'Bengali', fa: 'Persian', bs: 'Bosnian', sq: 'Albanian', hi: 'Hindi', ps: 'Pashto', id: 'Indonesian' };
const OWN_NAMES = { ar: 'العربية', ur: 'اردو', tr: 'türkçe', so: 'soomaali', fr: 'français', bn: 'বাংলা', fa: 'فارسی', bs: 'bosanski', sq: 'shqip', hi: 'हिन्दी', ps: 'پښتو', id: 'bahasa indonesia' };
export const nameList = langs => { const n = langs.map(c => LANG_NAMES[c] || c); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; };
// The screen languages the teacher switched on (settings/langs): the only ones a lesson is translated into.
export const screenLangs = v => (v && typeof v === 'object' ? WORD_LANGS.filter(c => v[c] === true) : []);

const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
const tidy = s => String(s).replace(/\s+/g, ' ').trim();

// ---------- the lines of a lesson ----------

// Everything a block can put on the screens, as `pub` would carry it at one moment or another (the question, its reveal, each clue,
// each buzzer question and its answer, each question of a board): walked with the same function the phones use (mapPub).
// answers(list) gets, after a question's own lines, the answers teams type for it: { en: the first that counts, also: the others, q: the
// question }, and for TOP ANSWERS `line` (the answer is a line on the board too) and `near`, the other answers of the same board.
function blockPubs(b, emit, answers) {
  if (!b || typeof b !== 'object' || b.asis === true) return;
  if (b.type === 'board') {
    const pb = publicBlock(b);
    if (pb.title === 'Question Board') delete pb.title;      // the name every new board starts with: not the teacher's words to ask for
    emit({ block: pb });
    for (const c of arr(b.cats)) for (const t of arr(c && c.tiles)) if (t && typeof t === 'object' && t.type) blockPubs(Object.assign({}, t, { cat: (c && c.name) || '' }), emit, answers);
    return;
  }
  const r = revealOf(b, {}), p = { block: publicBlock(b), reveal: r };
  if (b.type === 'top') r.rows = topAnswers(b).map(a => ({ text: String(a.text) }));
  if (b.type === 'clues') p.clue = { list: cleanClues(b) };
  emit(p);
  if (b.type === 'buzzer') for (const q of buzzQuestions(b)) emit({ block: p.block, bz: { q: clip(q.q, 300), ans: q.a ? clip(q.a, 200) : '' } });     // (as buzzer.js roomState clips them)
  if (b.type === 'blank' || b.type === 'clues') {
    const all = arr(b.answers).map(a => tidy(a == null ? '' : a)).filter(Boolean);
    // (a CLUE BY CLUE often only asks "Who am I?": its clues say what the word is about)
    answers([{ en: all[0], also: all.slice(1), q: b.type === 'blank' ? b.sentence : [b.question].concat(cleanClues(b)).join(' ') }]);
  }
  if (b.type === 'top') {
    const all = topAnswers(b).map(a => ({ en: tidy(a.text), also: altsOf(a), q: b.question, line: true }));
    for (const x of all) x.near = all.filter(y => y !== x);
    answers(all);
  }
}
export function partsOf(lesson) {
  const seen = new Map(), out = [];
  let lines;
  const open = (id, type) => { lines = []; out.push({ id, type, lines }); };
  const add = s => { for (const en of textLines(s)) { const k = wkey(en); if (!seen.has(k)) { const x = { k, en: tidy(en) }; seen.set(k, x); lines.push(x); } } return s; };
  const answers = list => {
    for (const a of list) {
      const k = akey(a.en), near = (a.near || []).map(y => ({ k: akey(y.en), en: y.en, also: y.also })).filter(y => y.k !== k);
      if (!k || a.en.length > ASK_MAX || ![a.en].concat(a.also).some(w => /\p{L}/u.test(w))) continue;      // (a bare number is typed the same everywhere)
      const had = seen.get(k);      // the same answer elsewhere in the lesson: asked once, but kept apart from the answers of both boards
      if (had) { had.near = had.near.concat(near); continue; }
      const x = { k, en: a.en, ans: true, q: tidy(a.q || ''), also: a.also, near };
      if (a.line) x.line = true;
      seen.set(k, x); lines.push(x);
    }
  };
  if (!lesson || typeof lesson !== 'object') return out;
  open('', 'title');
  if (typeof lesson.title === 'string') add(lesson.title);
  for (const b of arr(lesson.blocks)) { if (b && typeof b === 'object') open(b.id || '', b.type); blockPubs(b, p => mapPub(p, add), answers); }
  return out.filter(p => p.lines.length);
}
export const linesOf = lesson => [].concat(...partsOf(lesson).map(p => p.lines));
export const sumOf = lesson => { const ks = linesOf(lesson).map(x => x.k); return ks.length ? wkey(ks.join(' ')) : ''; };
// "Some of its lines are in this language": never a real stamp (wkey gives letters and digits only), so the lesson still needs that language.
export const PART = '-';
const stampOf = (d, lines, sum) => (lines.length && lines.every(x => d[x.k]) ? sum : Object.keys(d).length ? PART : null);
const has = (W, c, k) => !!(W && W[c] && typeof W[c][k] === 'string' && W[c][k]);
export const missing = (lines, W, langs) => lines.filter(x => langs.some(c => !has(W, c, x.k)));
export const missingIn = (lines, W, c) => lines.filter(x => !has(W, c, x.k)).length;
// Which of the languages that are on this lesson still needs (no stamp, PART, or a stamp of other words). From the lesson alone: no read.
export const needs = (lesson, langs, sum) => (sum ? langs.filter(c => !(lesson.said && lesson.said[c] === sum)) : []);

// ---------- the request ----------

// How many lines of answer (lines times languages) one request asks for at most, as the teacher chose in the sheet (250 a
// request made a long lesson in twelve languages a chore). "Less" is for an AI that cuts its replies short; a reply cut short costs
// nothing anyway (what arrived is kept, and the next request asks only for the rest).
export const SIZES = { less: 250, usual: 800, most: 3000 };
// The next request: { langs, batch, want }, or null when nothing is missing. batch: its lines, numbered from 1 in the lesson's order; want:
// { LANG: [the numbers this language is asked for] }, left out when every language of the request is asked for every line. It never asks a
// language for a line it has already. Two plans, and the one that asks for more is taken (on a tie the first):
//   the same lines for every language: the languages are grouped by the exact set of lines each still lacks; of every group, the first j
//     languages with as many of the group's lines as fit (budget / j). The biggest wins; on a tie the fewest languages (each language sees
//     more of the lesson at once, so its words stay the same all through);
//   each language its own lines (the few lines left over after a reply differ from language to language, and each
//     language got a small request of its own): the languages in their order, each with the lines it lacks, until the budget is full.
// When all of them lack the same lines (the first request of a lesson) there is only the first plan, even where it leaves a little room.
export function planOf(lines, W, langs, budget) {
  const groups = new Map(), lacks = [];
  for (const c of langs) {
    const at = [];      // (places in `lines`)
    lines.forEach((x, i) => { if (!has(W, c, x.k)) at.push(i); });
    if (!at.length) continue;
    lacks.push({ c, at });
    const sig = at.join(' ');
    if (!groups.has(sig)) groups.set(sig, { at, langs: [] });
    groups.get(sig).langs.push(c);
  }
  let best = null;
  for (const g of groups.values()) for (let j = 1; j <= g.langs.length; j++) {
    const n = Math.min(g.at.length, Math.max(1, Math.floor(budget / j))), size = n * j;
    if (!best || size > best.size) best = { size, langs: g.langs.slice(0, j), at: g.at.slice(0, n) };
  }
  if (!best) return null;
  const all = lacks.reduce((n, x) => n + x.at.length, 0);
  if (groups.size < 2 || Math.min(budget, all) <= best.size) return { langs: best.langs, batch: best.at.map(i => lines[i]) };
  const mine = [], num = new Array(lines.length).fill(0);      // num: 1 for a line that is asked for, then its number in the request
  let room = budget;
  for (const x of lacks) {
    if (room < 1) break;
    const at = x.at.slice(0, room);
    room -= at.length; mine.push({ c: x.c, at });
    for (const i of at) num[i] = 1;
  }
  const batch = lines.filter((x, i) => num[i]), plan = { langs: mine.map(x => x.c), batch };
  let n = 0;
  for (let i = 0; i < num.length; i++) if (num[i]) num[i] = ++n;
  if (mine.some(x => x.at.length < batch.length)) { plan.want = {}; for (const x of mine) plan.want[x.c] = x.at.map(i => num[i]); }
  return plan;
}
// How many requests are left at this size, if every reply comes back whole (a few dozen small loops: the sheet keeps the answer).
export function roundsLeft(lines, W, langs, budget) {
  const S = {};
  for (const c of langs) { S[c] = {}; for (const x of lines) if (has(W, c, x.k)) S[c][x.k] = '1'; }
  let n = 0;
  for (let p = planOf(lines, S, langs, budget); p && n < 999; p = planOf(lines, S, langs, budget)) {
    n++;
    for (const c of p.langs) for (const x of p.want ? p.want[c].map(i => p.batch[i - 1]) : p.batch) S[c][x.k] = '1';
  }
  return n;
}

// The request asks for the meaning, not word for word, and keeps
// every safeguard: one line in, one line out; quotes of the Qur'an, a hadith or a du'a untouched; ___, numbers and names kept; the
// meaning exact (religious teaching: nothing added, nothing left out). A reply that runs out of room stops after a whole line and
// leaves out [end]: readReply keeps what arrived, and the next request asks only for what is still missing.
// the lines a team TYPES as an answer are in the list too (ANSWER), and GROUND tells the AI what it is reading. The
// teacher has said yes to the exact words of GROUND: change none of them without asking.
export const GROUND = `This is Islamic teaching for Muslims. Read every line in that light.
- Never translate an Islamic name or term by its meaning, and never replace it with a word from another religion. Write it the way Muslims who speak that language write it. This covers: Allah; the name of the Prophet Muhammad; the names of the prophets, the angels and the companions; the Qur'an and the names of its surahs; the names of the prayers, the months and the places (Makkah, Madinah); and words such as salah, zakat, hajj, du'a, iman, sunnah, halal and haram.
- Keep every phrase of respect after a name ("peace be upon him", "may Allah be pleased with him", ﷺ): write it in the form Muslims who speak that language use, or leave it exactly as it is. Never drop it.
- If you are not sure how Muslims write a name or a term in that language, leave it exactly as it is in the English line.`;
// The name Allah. Its wording is the lead's: change none
// of it without asking. What a reply still lacks of it, the site puts right itself (say-names.js nameLost and notAllah, say-glory.js).
export const GLORY = `- The name Allah is always written as the name itself, in the letters of that language (Allah, الله, اللہ, আল্লাহ, अल्लाह). Never put a word that means "god" in its place (Tanrı, Dieu, Bog, Zot, Tuhan, Eebe, خدا and the like), even where Muslims who speak that language often say that word.
- After the name Allah, write the sign ﷻ. It is one character and it stays as it is in every language: do not translate it and do not write it out in words. It goes after the whole word that holds the name ("Allah’a ﷻ", "Allahu ﷻ", "الله ﷻ"). Leave it out only where words that glorify Allah already follow the name (keep those words as they are), inside a fixed phrase of remembrance or respect (bismillah, alhamdulillah, Allahu akbar, in sha Allah, "may Allah be pleased with him"), and inside a person's name (Abdullah).`;
// The signs of respect for the Prophet Muhammad, his companions, the prophets and the angels. All but ﷺ are written as codes here, so that nobody takes one for another: \uFD41 a man, \uFD42 a
// woman, \uFD43 several, \uFD44 two, \uFD47 a prophet or an angel (their font: css/base.css). The site follows Sunni usage: \uFD46 and \uFD4C are never
// written. The last line is for every sign, ﷻ too. The site itself puts in only a missing ﷺ (say-glory.js); it never guesses who is a companion.
export const RESPECT = `- For the phrases of respect below, the sign is the form to use, in every language. Each sign is one character: do not translate it and do not write it out in words. It goes after the whole word or name it belongs to. Never write the sign and the words together.
- After the name Muhammad, when it means the Prophet, always write the sign ﷺ. Where the English line has words of respect after the name ("peace be upon him", "peace and blessings be upon him", "(pbuh)", "(saw)"), write the sign in their place. Another person who is called Muhammad gets no sign.
- After the name of a companion of the Prophet (Abu Bakr, Umar, Aishah, Fatimah and the others), write: \uFD41 after a man; \uFD42 after a woman, his wives and daughters too; \uFD44 once after two companions who are named together; \uFD43 once after three or more who are named together. Where the English line has words of respect after the name ("may Allah be pleased with him", "(ra)"), write the sign in their place. Do this only where you are sure that the person is a companion: a later person with the same name gets no sign.
- After the name of a prophet who is named in the Qur'an (Adam, Nuh, Ibrahim, Musa, Isa and the others) and after the name of an angel (Jibril, Mikail, Israfil), write the sign \uFD47, after each such name. Where the English line has words of respect after the name ("peace be upon him", "(as)"), write the sign in their place. The Prophet Muhammad gets ﷺ, not this sign. A person of today with the same name gets no sign.
- This is teaching for Sunni Muslims (Ahl as-Sunnah): follow their usage in every language. Ali, Fatimah, Hasan and Husayn are companions: they get the companions' sign, never \uFD47, and no title that the English line does not have.
- In a line that begins with "ANSWER TO TYPE:" never write any of these signs.`;
const ANSWER = 'ANSWER TO TYPE:', ANS_LEN = 60, ANS_MAX = 6;      // (asked for: five; what an answer keeps at most: six words of 60 letters)
const askLine = x => (x.ans ? `${ANSWER} ${x.en} (${x.line ? 'one of the answers to' : 'the answer to'}: "${clip(x.q, 240)}"${x.also.length ? '; also accepted: ' + x.also.join(', ') : ''})` : x.en);
// Numbers as the request lists them: "3, 7 to 9, 12" (a run of three or more in one piece).
export function runsOf(ns) {
  const out = [];
  for (let i = 0; i < ns.length; i++) {
    let j = i;
    while (ns[j + 1] === ns[j] + 1) j++;
    if (j - i > 1) { out.push(`${ns[i]} to ${ns[j]}`); i = j; } else out.push(ns[i]);
  }
  return out.join(', ');
}
// want: as planOf gives it. Without it every language is asked for every line, and the text is the one it always was, letter for letter.
export function requestText(title, batch, langs, want) {
  const names = nameList(langs), one = langs.length === 1, it = one ? names : 'that language';
  const form = langs.map(c => [`[${c}]`].concat((want ? want[c].slice(0, 2) : [1, 2]).map(n => `${n}. line ${n} in ${LANG_NAMES[c]}`)).join('\n')).join('\n');
  const ask = want ? `Please translate the numbered lines below into ${names}. Not every language needs every line (I have the others already): further down, each language is given the numbers of the lines it needs.` : `Please translate each numbered line below into ${names}.`;
  const keepAll = want ? 'keep the numbers, never join or split a line, and leave out none of the lines listed for a language.' : 'keep the numbers, and never join, split or leave out a line.';
  const which = want ? `Which lines each language needs. Translate only these for it, each under its own number, and write nothing for the other lines:
${langs.map(c => `${c} (${LANG_NAMES[c]}): ${runsOf(want[c])}`).join('\n')}

` : '';
  const eg = batch.findIndex(x => x.ans) + 1, typed = !eg ? '' : `
A line that begins with "${ANSWER}" is different. The teams type this answer on their phones, and what they type is compared with your words. What stands in brackets after it only tells you what the question was.
- Do not write a sentence. Write the words that a person who speaks ${it} would type for this answer, separated by " / ".
- First the everyday word, in the language's own letters. Then other common words or spellings for the same answer, if there are any. For a language that is not written in Latin letters, also its common spelling in English letters. At most five in all.
- Do not add spellings that only leave out accents or special letters: those are accepted already.
- A name stays a name, written the way Muslims who speak that language write it.
- Only words you are sure of, and never words taken from an ayah, a hadith or a du'a.
- The reply line holds only its number and the words, for example: ${eg}. word / another word
`;
  return `I teach a weekly Islamic study circle (halaqah). I speak warmly and simply to young people of about 10 to 18 and their families. I wrote a lesson in English, "${tidy(title || 'Untitled lesson')}": slides and quiz questions shown on a big screen and on the phones in the room. Many in the room read ${names} more easily than English.

${ask} Translate the meaning, not word for word: each line should read as if a good teacher who grew up speaking ${it} had written it for these young people.
- Do not follow the English word order. An English idiom or figure of speech becomes the natural way to say the same thing in ${it}, never a literal copy.
- Keep the tone: friendly, clear and respectful. No street talk, and no stiff or bookish words.
- Keep the meaning exact. This is religious teaching: add nothing, leave nothing out.
- Use the same word for the same thing all through the lesson (a word in a question and in its answers must match).
- A line that is only a short answer or a choice (one or a few words) stays short: the word a young person would really say or type.
- One line in, one line out: ${keepAll}
- If a line quotes the Qur'an, a hadith or a du'a, do not translate it: write that line exactly as it is.
- Keep ___ (the blank that is filled in) and numbers exactly as they are. A name stays that name.
- A word written in Arabic letters, and the sign ﷺ, stay exactly as they are.
- If you run out of room, stop after a complete line and do not write [end]; I will ask for the rest.

${GROUND}
${GLORY}
${RESPECT}
${typed}
${which}Answer with nothing but this, inside one code block, and finish with the line [end]:
${form}
[end]

The lines:
${batch.map((x, i) => `${i + 1}. ${askLine(x)}`).join('\n')}
`;
}

// ---------- the reply ----------

// Read forgivingly: code fences, blank lines and any chatter are passed over. "[tr]", "Turkish:", "**Türkçe**" start a language;
// "3." "3)" "3 -" "3:" start line 3 (Arabic and Persian digits too). With no language heading at all, numbers starting again at 1
// move on to the next language in the request's order. Without the closing [end] the reply was cut off: its last line may be
// half a line, so it is left out (the next request asks for it again).
const MARKS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const DIGITS = s => s.replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x660)).replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x6F0));
function headOf(line, langs) {
  const h = line.replace(/[[\]#*:=_()`.\-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!h || h.length > 30) return null;
  if (h === 'end') return 'end';
  for (const c of langs) {
    const en = (LANG_NAMES[c] || '').toLowerCase(), own = OWN_NAMES[c] || '';
    if (h === c || h === en || h === own || h === en + ' ' + c || h === c + ' ' + en || h === own + ' ' + c || h === en + ' ' + own || h === en + ' translation') return c;
  }
  return null;
}
// want (planOf): in such a request a language's numbers need not start at 1, so lines without a heading are held back and shared out together.
export function readReply(text, langs, want) {
  const by = {}, doubles = [];
  for (const c of langs) by[c] = new Map();
  let cur = langs.length === 1 ? langs[0] : null, auto = -1, last = 0, ended = false, lastSet = null, loose = [];
  const add = (c, n, t) => { if (by[c].has(n)) { doubles.push({ c, n }); lastSet = null; } else { by[c].set(n, t); lastSet = { c, n }; } };
  const share = (to, cut) => { const cs = loose.length ? sharedOut(loose.map(x => x.n), to, want, cut) : null; if (cs) loose.forEach((x, i) => add(cs[i], x.n, x.t)); loose = []; };
  for (const raw of String(text || '').replace(MARKS, '').split(/\r?\n/)) {
    const line = DIGITS(raw.trim());
    if (!line || /^(```|~~~)/.test(line)) continue;
    const head = headOf(line, langs);
    if (head === 'end') { ended = true; break; }
    if (head) { share(langs.slice(0, langs.indexOf(head))); cur = head; last = 0; continue; }
    const m = line.replace(/^[*_>\s]+(?=\d)/, '').match(/^(\d{1,4})\s*[.):\-\u2013\u060C\u06D4]\s*(.*)$/);
    if (!m) continue;
    const n = +m[1], t = tidy(m[2].replace(/^\*\*|\*\*$/g, '').replace(/^`+|`+$/g, ''));
    let c = cur;
    if (!c && want) { loose.push({ n, t }); continue; }
    if (!c) { if (auto < 0 || (n === 1 && last >= 1)) auto++; c = langs[auto]; if (!c) continue; }
    add(c, n, t);
    last = n;
  }
  share(langs, !ended);
  let cut = null;
  if (!ended && lastSet) { cut = lastSet; by[cut.c].delete(cut.n); }
  return { by, doubles, cut, ended };
}
// Whose are the lines without a heading (ns: their numbers, in the order they came), when each language was asked for its own lines? A
// number that does not go up starts a new piece. They are read only when nothing else can be meant: exactly the numbers asked for, one
// language after the other; or as many pieces as languages, each with only numbers its language was asked for, or each with every line of
// the request (cut: the last may stop early). Otherwise null, nothing is read: a line must never be kept under another language, and the
// next request asks again.
function sharedOut(ns, langs, want, cut) {
  const all = [].concat(...langs.map(c => want[c].map(n => ({ c, n })))), top = Math.max(...Object.keys(want).map(c => want[c][want[c].length - 1])), runs = [];
  ns.forEach((n, i) => { if (!i || n <= ns[i - 1]) runs.push([]); runs[runs.length - 1].push(n); });
  const every = runs.every((r, i) => r.every((n, j) => n === j + 1) && (r.length === top || (cut && i === runs.length - 1)));
  if (ns.length === all.length && ns.every((n, i) => n === all[i].n)) return every && runs.length < langs.length ? null : all.map(x => x.c);      // (every line, and a language left out, can look the same)
  if (runs.length !== langs.length || !(every || runs.every((r, i) => r.every(n => want[langs[i]].indexOf(n) >= 0)))) return null;
  return [].concat(...runs.map((r, i) => r.map(() => langs[i])));
}

// Looking a translated line over. The unit is a function (the English line, the translated line, its language) that
// gives a reason in plain words, or '' when it sees nothing wrong. A line with a reason is FLAGGED, not refused: the sheet shows it and
// leaves it out unless the teacher ticks it, and it stays to do, so the next request asks for it again. This one is always looked at:
// words in Arabic letters (ﷺ too) that the English line holds must still be there. Another look (say-names.js) comes in through `looks`.
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+/g;
// Marks, tatweel and the shapes the same letter has on a Persian or Urdu keyboard are not a difference; ﷺ is the same as its words.
// So are the signs that NFKD leaves whole: the request asks for them in place of the words.
const SAID = { '\uFD41': 'رضي الله عنه', '\uFD42': 'رضي الله عنها', '\uFD43': 'رضي الله عنهم', '\uFD44': 'رضي الله عنهما', '\uFD47': 'عليه السلام' };
const plainArabic = s => String(s).replace(MARKS, '').replace(/[\uFD41-\uFD44\uFD47]/g, x => ' ' + SAID[x] + ' ').normalize('NFKD').replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
  .replace(/\u06A9/g, '\u0643').replace(/[\u0649\u06CC]/g, '\u064A').replace(/[\u06C1\u06BE]/g, '\u0647').replace(/\s+/g, ' ');
export function arabicLost(en, text) {
  const there = plainArabic(text);
  for (const run of String(en).match(ARABIC) || []) {
    const word = run.replace(/^[\u060C\u061B\u061F\u066A-\u066D\u06D4]+|[\u060C\u061B\u061F\u066A-\u066D\u06D4]+$/g, '');
    if (/[\p{L}\uFD40-\uFD4F\uFDFD-\uFDFF]/u.test(word) && !there.includes(plainArabic(word))) return t('the Arabic word “{word}” is not in this line', { word });
  }
  return '';
}

// The words of a reply's answer line: { words: at most ANS_MAX, none twice, long: one was too long }.
const bare = s => s.replace(/^[\s*_"“”`«»(\[]+|[\s*_"“”`«»)\].]+$/g, '');      // (as langs-add.js)
const SIGNS = /[\uFD40-\uFD4F\uFDFA\uFDFB\uFDFE\uFDFF\u0610-\u0613]/g;
function cutAnswer(s) {
  const words = [], seen = new Set();
  let long = false;
  const body = s.replace(/^\W*answer to type\s*[:\uFF1A]?/i, '').replace(/\((?:one of the answers|the answer) to:.*$/i, '').replace(/[([][^()[\]]*[)\]]/g, ' ').replace(SIGNS, ' ');      // (a remark in brackets is not a word to type, nor is a sign of respect after a name)
  for (const part of body.split(/[/|\uFF0F]/)) {
    const w = tidy(bare(part)), key = normText(w).replace(/ /g, '');
    if (!key || seen.has(key)) continue;
    if (w.length > ANS_LEN) { long = true; continue; }
    seen.add(key); words.push(w);
  }
  return { words: words.slice(0, ANS_MAX), long };
}
// Leaves out of a language's answers every word that would count for another answer of the same TOP ANSWERS board (its English words, its
// line on the board and its words in this language, from this reply or kept already). The first word of each answer has its choice
// first, then the others. rows: [{ it, n, words }]; line(k): the kept or new translation of a shown line. Gives why, per word left out.
function settle(rows, d, line) {
  const mine = new Map(rows.map(r => [r.it.k, []])), why = [];
  const wordsOf = y => [y.en].concat(y.also, line(wkey(y.en)), mine.get(y.k) || wordsIn(d[y.k])).filter(Boolean);
  const take = (r, w) => {
    const other = r.it.near.find(y => matchAny(w, wordsOf(y)));
    if (other) why.push({ n: r.n, why: t('“{word}” already counts for “{other}” on the same board', { word: w, other: other.en }) }); else mine.get(r.it.k).push(w);
  };
  for (const r of rows) if (r.words.length) take(r, r.words[0]);
  for (const r of rows) for (const w of r.words.slice(1)) take(r, w);
  for (const r of rows) r.words = r.words.filter(w => mine.get(r.it.k).includes(w));
  return why;
}

// The reply against the request's lines (batch, numbered from 1): per language the lines that can be kept (ok), those that lost something
// (flagged, with why) and those refused, why. o.W: the words kept already; o.looks: more functions like arabicLost (names: answers too);
// o.drop(the English answers, a word, its language): true for a word that may never count for them (say-names.js notAllah): it is left out.
// o.sign(the English line, the translated line, its language): the shown line with ﷻ after Allah and ﷺ after the Prophet Muhammad (say-glory.js withSigns), only
// for a reply: a line typed on the words page stays as the teacher typed it.
// o.want (planOf): a line of the request that a language was not asked for is passed over in silence (it has it already, perhaps typed by hand).
// But a language whose lines came numbered anew (renumbered) keeps nothing of this reply: a line under a wrong number is a wrong meaning on a slide.
// Asked for 3, 7 and 12, answered as 1, 2, 3: no more lines than were asked for, and a number that was not. Which line is meant is not
// guessed: the next request asks again. A reply that translated every line of the request holds more than were asked for, and is read as it stands.
const renumbered = (ns, want) => ns.length <= want.length && ns.some(n => want.indexOf(n) < 0);
const blanks = s => (String(s).match(/_{2,}/g) || []).length;
export function checkReply(reply, batch, langs, o = {}) {
  const out = {}, looks = o.looks || [];
  for (const c of langs) {
    const ok = [], flagged = [], refused = [], typed = [], d = (o.W && o.W[c]) || {}, mine = o.want ? new Set(o.want[c]) : null, extra = n => !!(mine && batch[n - 1] && !mine.has(n));
    const got = reply.by[c] || new Map(), cutAt = reply.cut && reply.cut.c === c ? [reply.cut.n] : [], anew = !!mine && renumbered([...got.keys()].concat(cutAt), o.want[c]);
    const whyOf = (it, text, all) => all.reduce((was, f) => was || f(it.en, text, c), '');
    const put = (it, n, text, all) => { const why = whyOf(it, text, all), x = { n, k: it.k, en: it.en, text }; if (it.ans) x.ans = true; if (why) flagged.push({ ...x, why }); else ok.push(x); };
    for (const [n, s] of got) {
      if (anew) { refused.push({ n, why: t('not in the request') }); continue; }
      if (extra(n)) continue;
      const it = batch[n - 1];
      if (!it) refused.push({ n, why: t('not in the request') });
      else if (!s) refused.push({ n, why: t('empty') });
      else if (it.ans) {
        const a = cutAnswer(s);
        if (a.long || !a.words.length) refused.push({ n, why: a.long ? t('longer than {n} letters', { n: ANS_LEN }) : t('empty') });
        const never = o.drop ? a.words.filter(w => o.drop([it.en].concat(it.also), w, c)) : [], words = a.words.filter(w => never.indexOf(w) < 0);
        if (never.length) refused.push({ n, why: (!words.length && whyOf(it, never.join(' / '), looks)) || never.join(' / ') });
        if (words.length) typed.push({ it, n, words });
      }
      else if (s.length > LINE_MAX) refused.push({ n, why: t('longer than {n} letters', { n: LINE_MAX }) });
      else if (blanks(s) !== blanks(it.en)) refused.push({ n, why: t('the ___ went missing') });
      else put(it, n, o.sign ? o.sign(it.en, s, c) : s, [arabicLost].concat(looks));
    }
    if (typed.length) {
      const now = new Map(ok.map(x => [x.k, x.text]));
      refused.push(...settle(typed, d, k => now.get(k) || d[k]));
      for (const r of typed) if (r.words.length) put(r.it, r.n, r.words.join(' / '), looks);
    }
    for (const d of reply.doubles) if (d.c === c && !extra(d.n)) refused.push({ n: d.n, why: t('came twice (the first was kept)') });
    if (reply.cut && reply.cut.c === c && !extra(reply.cut.n)) refused.push({ n: reply.cut.n, why: t('cut off (the reply has no [end])') });
    for (const list of [ok, flagged, refused]) list.sort((a, b) => a.n - b.n);
    out[c] = { ok, flagged, refused };
  }
  return out;
}

// Saves what can be kept, read against the lesson as it is now (read again first): each language's record is written whole, with
// only the lines the lesson has now (leftovers of changed sentences go), the new lines over the old. Then the stamp: said/LANG =
// sumOf(lesson) when every line has that language, PART when some have it, else none. Gives back { W: the words now, n: lines saved } or { gone }.
export async function saveReply(id, by, rows) {
  const lAt = lessonAt(id, by || undefined), wAt = wordsAt(id, by || undefined);
  const [l, had] = await Promise.all([db.get(lAt), db.get(wAt)]);
  if (!l || typeof l !== 'object') return { gone: true };
  const now = linesOf(l), keys = new Set(now.map(x => x.k)), sum = sumOf(l), W = Object.assign({}, had && typeof had === 'object' ? had : {}), patch = {}, stamps = {};
  let n = 0;
  for (const c of Object.keys(rows)) {
    if (WORD_LANGS.indexOf(c) < 0 || !rows[c].length) continue;
    const old = W[c] && typeof W[c] === 'object' ? W[c] : {}, d = {};
    for (const k of Object.keys(old)) if (keys.has(k) && typeof old[k] === 'string' && old[k]) d[k] = old[k];
    for (const r of rows[c]) if (keys.has(r.k)) { d[r.k] = r.text; n++; }
    patch[c] = Object.keys(d).length ? d : null; W[c] = d;
    stamps['said/' + c] = stampOf(d, now, sum);
  }
  if (!Object.keys(patch).length) return { W, n: 0 };
  await db.update(wAt, patch);
  await db.update(lAt, stamps);
  return { W, n };
}
// One line or answer (k: its key in linesOf) of a lesson in one language, changed by hand: checked as a line of a reply is, saved alone, and
// the stamp said/LANG put right after it. An empty text takes the line away (it shows in English again, and the next request asks for it).
// o.looks and o.drop as in checkReply; o.anyway: save it although a look gave a reason. Gives back one of
//   { gone }          the lesson is not there any more        { changed }   the lesson has no such line now
//   { why }           refused, nothing saved                  { flag, text }   a look gave a reason, nothing saved
//   { saved: true, text, left }      saved as `text` ('' when taken away); left: why some words of an answer were left out
export async function saveLine(id, by, c, k, text, o = {}) {
  if (WORD_LANGS.indexOf(c) < 0) return { changed: true };
  const at = wordsInAt(id, c, by || undefined), stamp = saidAt(id, c, by || undefined);
  const [l, had] = await Promise.all([db.get(lessonAt(id, by || undefined)), db.get(at)]);
  if (!l || typeof l !== 'object') return { gone: true };
  const lines = linesOf(l), it = lines.find(x => x.k === k), s = tidy(text == null ? '' : text);
  if (!it) return { changed: true };
  if (!s) {      // (the stamp first, as removeLang: cut short, the lesson is never stamped whole without this line)
    await db.set(stamp, PART); await db.remove(at + '/' + k);
    if (!Object.keys((await db.get(at)) || {}).length) await db.remove(stamp);
    return { saved: true, text: '', left: [] };
  }
  const x = checkReply({ by: { [c]: new Map([[1, s]]) }, doubles: [], cut: null }, [it], [c], { W: { [c]: had || {} }, looks: o.looks, drop: o.drop })[c];
  const row = x.ok[0] || x.flagged[0], left = x.refused.map(r => r.why);
  if (!row) return { why: left[0] };
  if (row.why && !o.anyway) return { flag: row.why, text: row.text };
  await db.set(at + '/' + k, row.text);
  const now = (await db.get(at)) || {};      // (read after the write: of two lines saved at once, the later one sees both)
  await db.set(stamp, stampOf(now, lines, sumOf(l)));
  return { saved: true, text: row.text, left };
}
// Removes one language's translation of a lesson ("Remove" in the sheet): first the stamp said/LANG (so that a removal cut
// short leaves the lesson "needing" that language, never stamped without its words; heal puts a stamp back if the words stayed),
// then words/UID/LID/LANG. The people who may write the words may remove them (database.rules.json "words" and "lessons").
// A halaqah already running keeps what its remote sent (sessions/CODE/say) until it ends: it is not touched.
export async function removeLang(id, by, c) {
  if (WORD_LANGS.indexOf(c) < 0) return;
  await db.remove(saidAt(id, c, by || undefined));
  await db.remove(wordsInAt(id, c, by || undefined));
}
// A language whose every line is there already, but whose stamp is missing or old (the lesson builder saved over it, or a copy):
// the stamp is put right, nothing else. A language with some lines and no stamp at all (kept earlier) gets PART.
export async function heal(l, by, W, langs) {
  const lines = linesOf(l), sum = sumOf(l), up = {};
  if (!sum) return;
  for (const c of langs) if (!missingIn(lines, W, c) && !(l.said && l.said[c] === sum)) up['said/' + c] = sum;
  for (const c of WORD_LANGS) if (W && W[c] && typeof W[c] === 'object' && Object.keys(W[c]).length && !(l.said && l.said[c]) && !up['said/' + c]) up['said/' + c] = PART;
  if (Object.keys(up).length) await db.update(lessonAt(l.id, by || undefined), up);
}

// ---------- in a halaqah ----------

// The words `pub` needs now, per language: { LANG: { KEY: text } }, only what W has. title: the lesson's title (the big screen's
// top line). Nothing that `pub` does not show: a coming question, a hidden answer or a later clue is never in it, and a typed answer's
// words only once `pub.reveal` holds the answer itself.
export function sayOf(pub, W, title) {
  const keys = [], add = s => { for (const en of textLines(s)) keys.push(wkey(en)); return s; };
  if (typeof title === 'string') add(title);
  if (pub && typeof pub === 'object') mapPub(pub, add, en => { keys.push(akey(en)); return en; });
  const out = {};
  for (const c of Object.keys(W || {})) {
    const d = W[c], o = {};
    if (!d || typeof d !== 'object' || WORD_LANGS.indexOf(c) < 0) continue;
    let n = 0;
    for (const k of keys) if (typeof d[k] === 'string' && d[k]) { o[k] = d[k]; n++; }
    if (n) out[c] = o;
  }
  return out;
}
// The remote's writer of sessions/CODE/say: give it what `pub` is (about to be). It writes only when `pub` needs a line the record
// does not hold yet, each such language whole, in one update. Gives back a promise (true when it wrote).
export function sayer(code, W, title) {
  const sent = {};      // LANG -> what say/LANG holds now (as far as this remote knows)
  return pub => {
    const want = sayOf(pub, W, title), patch = {};
    for (const c of Object.keys(want)) { const had = sent[c] || {}; if (Object.keys(want[c]).some(k => had[k] !== want[c][k])) patch[c] = want[c]; }
    const cs = Object.keys(patch);
    if (!cs.length) return Promise.resolve(false);
    for (const c of cs) sent[c] = patch[c];
    return db.update(sayAt(code), patch).then(() => true, err => { for (const c of cs) if (sent[c] === patch[c]) delete sent[c]; throw err; });
  };
}
