// Quicker ways to fill a lesson: paste it in as plain text (typed by you, or drafted by a
// helper and checked by you), start from a ready outline, or reuse blocks from another lesson.
// The lesson format (its keywords, the outlines' text, the example in the box) and what is copied into an AI chat stay in English:
// the parser reads them. What the teacher reads on screen goes through t().
// words: lead
import { html, arr, invalidate } from './ui.js';
import { icon, closeX } from './icons.js';
import { TYPES, SPEAK, TILE_TYPES, newBlock, newTopAnswer, summary, problems, isGraded, normText, cleanOptions, cleanPairs, cleanItems, topAnswers, ACCEPT_MAX, typeLabel } from './blocks.js';
import { hardest } from './history.js';
import { buzzerRead, buzzerDetail } from './buzzer.js';
import { cleanClues, MAX_CLUES } from './clues.js';
import { cleanAt, placeNamed } from './slide-pic.js';
import { THEMES } from './themes.js';
import { helperText, fixText, SIZES, sizeName } from './lesson-help.js';
import { t, tn } from './i18n.js';

// ---------- reading a lesson written as text ----------

// A block starts with one of these words and a colon. Longer names are tried first.
const BLOCK_WORDS = {
  lesson: ['lesson name', 'lesson title', 'lesson'],
  title: ['title', 'section'],
  slide: ['slide', 'teaching', 'teach'],
  ayah: ['ayah', 'ayat', 'verse', 'quran', "qur'an"],
  hadith: ['hadith', 'hadeeth'],
  choice: ['multiple choice', 'question', 'quiz', 'mcq', 'q'],
  truefalse: ['true or false', 'true/false', 'true false', 't/f', 'tf'],
  blank: ['fill in the blanks', 'fill in the blank', 'fill-in', 'fill in', 'blank'],
  match: ['matching', 'match', 'pairs'],
  order: ['put in order', 'in order', 'order', 'sequence'],
  guess: ['closest guess', 'guess', 'estimate'],
  short: ['short answer', 'discussion', 'discuss', 'reflection', 'reflect'],
  poll: ['poll', 'vote'],
  top: ['top answers', 'top answer', 'survey'],
  board: ['question board', 'board'],
  cloud: ['word cloud', 'cloud'],
  memorise: ['memorise', 'memorize', 'learn by heart'],
  buzzer: ['buzzer round', 'buzzer'],
  spot: ['find it on the picture', 'find it', 'on the map'],
  clues: ['clue by clue', 'clues', 'who am i', 'what am i'],
  category: ['category'],
  // settings of the whole lesson, not blocks
  theme: ['theme'],
  together: ['play together'],
  rising: ['later questions worth more', 'later questions are worth more'],
};
const SETTINGS = ['theme', 'together', 'rising'];
// Lines inside a block that start with one of these words and a colon.
const SUB_WORDS = {
  answer: ['correct answer', 'answers', 'answer', 'correct'],
  notes: ["teacher's notes", 'teacher notes', 'notes', 'note'],
  listen: ['listen for', 'listen'],
  translation: ['translation', 'meaning'],
  arabic: ['arabic'],
  reference: ['reference', 'source', 'ref'],
  subtitle: ['subtitle', 'line underneath'],
  caption: ['caption'],
  heading: ['heading', 'header'],
  body: ['key points', 'bullets', 'content', 'body', 'text'],
  options: ['options', 'choices'],
  points: ['points', 'pts'],
  seconds: ['answer time', 'seconds', 'time'],
  discuss: ['talk time'],
  guesses: ['guesses'],
  unit: ['unit'],
  picture: ['picture idea', 'picture', 'image', 'photo'],
  place: ['picture place', 'picture position'],
  turns: ['take turns', 'turns'],
  showq: ['show the questions', 'show questions', 'show question'],
  showa: ['show the answers', 'show answers', 'show answer'],
};
const WORDS = [];
for (const [name, ws] of Object.entries(BLOCK_WORDS)) for (const w of ws) WORDS.push([w, 'block', name]);
for (const [name, ws] of Object.entries(SUB_WORDS)) for (const w of ws) WORDS.push([w, 'sub', name]);
WORDS.sort((a, b) => b[0].length - a[0].length);
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
// "QUESTION: …", "Question 3: …", "2. Slide: …", "## TRUE OR FALSE: …", "QUESTION (200): …"
const KEY_RE = new RegExp('^(?:#{1,6}\\s*)?(?:\\d{1,2}[.)]\\s*)?(?:[-*•–]\\s*)?('
  + WORDS.map(w => reEsc(w[0]).replace(/ /g, '\\s+').replace(/'/g, "['’]")).join('|')
  + ')(?:\\s*#?\\d{1,2})?(?:\\s*\\(([^)]{0,40})\\))?\\s*[:：]\\s*(.*)$', 'i');
const lookup = w => { const k = w.toLowerCase().replace(/\s+/g, ' ').replace(/’/g, "'"); return WORDS.find(x => x[0] === k); };
const isCaps = w => w === w.toUpperCase() && /[A-Z]/.test(w);

const TILE_KINDS = ['choice', 'truefalse', 'blank'];   // what can sit on a Question Board
const FREE = ['slide', 'match'];                        // blocks whose own lines may well begin "Word: …"
const LISTS = ['choice', 'poll', 'order', 'top', 'match', 'clues'];
const RUN_ON = ['short', 'guess', 'spot', 'truefalse', 'blank'];
const NUMERIC = ['points', 'seconds', 'discuss', 'guesses'];
const SPEAK_KINDS = ['title', 'slide', 'ayah', 'hadith'];
const MAX_BLOCKS = 80;

const RIGHT_END = /\s*(?:\*+|✓|✔|✅|☑️?|\(\s*(?:the\s+)?(?:correct|right)(?:\s+answer)?\s*\)|\[\s*(?:correct|right)\s*\]|(?:<-+|←)\s*(?:correct|right)(?:\s+answer)?)\s*$/i;
const RIGHT_START = /^\s*(?:[-*•–]\s+)?(?:✓|✔|✅|☑|\[[xX✓✔]\]|\*\(?[A-Ha-h1-9][.)])/;
const NAMED = /^(?:the\s+|a\s+)?(?:du['’‘ʿ]?a|surah?|ayah|ayat|verse|hadith|dhikr|adhkar|tasbih)\b/i;      // "MEMORISE: The du'a when leaving the house", nothing under it: the name of the words, not the words
const LABEL = /^\s*(?:[-*•–]\s+)?\*?\(?([A-Ha-h])[.)]\s+/;
const MARKER = /^\s*(?:[-*•–]\s+|✓|✔|✅|☑|\[[ xX✓✔]?\]|\*?\(?[A-Ha-h][.)]\s+|\(?\d{1,2}[.)]\s+)/;
// A closing remark around the lesson rather than part of it.
const CHATTER = /^(?:let me know|would you like|do you want me|want me to|shall i\b|i hope (?:this|that|it)|hope (?:this|that|it) helps|feel free|i can also|if you(?:'d|’d| would) like|happy to\b|please (?:note|verify|review|check|double))/i;

// "- text", "A) text", "3. text", "[x] text" without the marker in front
const bare = s => s.replace(/^\s*(?:[-*•–]\s+)?(?:(?:✓|✔|✅|☑️?|\[[ xX✓✔]?\])\s*)?\*?(?:\(?[A-Ha-h][.)]\s+|\(?\d{1,2}[.)]\s+)?/, '').trim();
const opt = s => bare(s.replace(RIGHT_END, '')).replace(/^[*_]+|[*_]+$/g, '').trim();
const bullet = s => s.replace(/^\s*[-*•–]\s+/, '').trim();
const isArabic = s => (s.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length > (s.match(/[A-Za-z]/g) || []).length;
const yes = (v, d) => (/^\s*(?:y|yes|true|on|1)\b/i.test(String((v == null ? '' : v))) ? true : /^\s*(?:n|no|false|off|0)\b/i.test(String((v == null ? '' : v))) ? false : d);
// Only the first number counts: in "30 (seconds; 0 means no limit)" that is 30.
const firstNum = v => (String((v == null ? '' : v)).replace(/(\d),(?=\d{3}\b)/g, '$1').match(/\d+(?:\.\d+)?/) || [''])[0];
const clamp = (v, lo, hi, d) => { const n = parseInt(firstNum(v), 10); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const secs = (v, lo, hi, d) => { const n = parseFloat(firstNum(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(/min/i.test(String(v)) ? n * 60 : n))) : d; };
const pad = (list, n, make) => { while (list.length < n) list.push(make()); return list; };
const asBool = s => (/^(t|true|yes|correct|right)\b/i.test(s) ? true : /^(f|false|no|incorrect|wrong)\b/i.test(s) ? false : null);
const splitAnswers = s => { const list = String(s || '').split(/\s*(?:\/|\||;|\u061B|\u060C|\bor\b)\s*/i).map(x => x.replace(/^[*_\s]+|[*_\s.]+$/g, '')).filter(Boolean); return list.length ? list : ['']; };
const splitList = v => (v ? (/[;|]/.test(v) ? v.split(/\s*[;|]\s*/) : v.split(/\s*,\s*/)).map(s => s.trim()).filter(Boolean) : []);
const pairOf = t => {
  for (const re of [/\s*(?:=>|->|→|⇒|↔|=|\||\t)\s*/, /\s+[-–—]\s+/, /\s*[:：]\s+/]) { const m = t.match(re); if (m && m.index > 0) return [t.slice(0, m.index).trim(), t.slice(m.index + m[0].length).trim()]; }
  return [t, ''];
};

// Which words of a sub line apply to which kind of block. Elsewhere the line is ordinary words.
function applies(name, kind) {
  if (kind === 'board') return name === 'notes' || name === 'seconds' || name === 'discuss';
  if (kind === 'memorise') return ['notes', 'listen', 'translation', 'reference', 'body'].includes(name);
  switch (name) {
    case 'notes': return true;
    case 'listen': case 'body': return kind === 'slide' || kind === 'ayah' || kind === 'hadith';
    case 'translation': case 'arabic': case 'reference': return kind === 'ayah' || kind === 'hadith';
    case 'subtitle': return kind === 'title';
    case 'caption': case 'heading': return kind === 'slide';
    case 'options': return kind === 'choice' || kind === 'poll';
    case 'guesses': return kind === 'top';
    case 'unit': return kind === 'guess';
    case 'picture': return kind === 'slide' || kind === 'spot';
    case 'place': return kind === 'slide';
    case 'turns': return kind === 'top';
    case 'showq': case 'showa': return kind === 'buzzer';
    default: return !SPEAK_KINDS.includes(kind); // answer, points, seconds, discuss
  }
}

export function parseLesson(text) {
  const src = String(text || '').split(/\r?\n/);
  const clean = s => s.replace(/\*\*/g, '').replace(/^\s*>+\s?/, '').trim();
  const starts = s => KEY_RE.test(s) || /^#{1,6}\s*\S/.test(s);
  // how many lines of plain words there are from here to the next empty line or block
  const para = i => { let n = 0; for (let j = i; j < src.length; j++) { const s = clean(src[j]); if (!s || starts(s)) break; n++; } return n; };
  const settings = {}, remarks = [];
  let title = '', cur = null, mode = '', gap = true, open = null, cat = null;
  const raws = [], skipped = [];
  const raw = (kind, head, more) => ({ kind, head, lines: [], sub: {}, ...more });
  const add = r => {
    if (open && TILE_KINDS.includes(r.kind)) { if (!cat) { cat = { name: '', tiles: [] }; open.cats.push(cat); } cat.tiles.push(r); }
    else { open = cat = null; raws.push(r); }
    cur = r; mode = '';
  };
  // A loose line after an empty line is often a remark around the lesson ("Let me know if…"),
  // not part of the block above it. It is left out unless it clearly carries the block on.
  const chatter = (line, i) => {
    if (CHATTER.test(line)) return true;
    const marked = MARKER.test(line), listed = cur.lines.filter(l => MARKER.test(l.text)).length;
    if (RUN_ON.includes(cur.kind)) return !marked;
    if (cur.kind === 'match' && /=>|->|→|=|\|/.test(line)) return false;
    if (LISTS.includes(cur.kind)) return !marked && (cur.sub.answer !== undefined || cur.lines.length > 0 || para(i) < 2);
    if (cur.kind === 'slide') return !marked && listed >= 1;
    return false;
  };

  for (let i = 0; i < src.length; i++) {
    const boldAll = /^\s*(?:[-*•]\s+)?\*\*[^*].*\*\*\s*$/.test(src[i]);
    const line = clean(src[i]);
    if (!line) { mode = ''; gap = true; continue; }
    if (/^`{3}/.test(line)) continue;                                                // the fence around copied text
    if (/^(?:-{3,}|={3,}|\*{3,})$/.test(line)) { mode = ''; gap = true; continue; }  // a rule between sections
    const afterGap = gap;
    gap = false;
    const bulleted = /^[-*•–]\s+/.test(line);
    const m = line.match(KEY_RE), hit = m && lookup(m[1]);
    let key = null;
    if (hit) {
      const free = !!cur && FREE.includes(cur.kind);
      key = { block: hit[1] === 'block', name: hit[2], value: m[3].trim(), paren: m[2] || '', caps: isCaps(m[1]), phrase: /\s/.test(m[1].trim()) };
      // "SLIDE:" on its own, with "Title: …" underneath
      if (key.name === 'title' && cur && !afterGap && (cur.kind === 'slide' || cur.kind === 'board') && !cur.head && !cur.lines.length) { cur.head = key.value; mode = ''; continue; }
      // Written in capitals it is always a block. Otherwise "Hadith: the sayings of the Prophet" inside a
      // slide or a matching list is that block's own words, and so is a bullet that starts with such a word.
      if (key.block && !key.caps && (free ? !afterGap || bulleted : bulleted && !afterGap && !!cur)) key = null;
      else if (!key.block && !key.caps && bulleted && free && !key.phrase) key = null;
      else if (!key.block && cur && (!applies(key.name, cur.kind) || (NUMERIC.includes(key.name) && !key.caps && !/^\d/.test(key.value)))) key = null;
    }
    if (key && key.block) {
      const v = key.value;
      mode = '';
      if (key.name === 'lesson') { title = v; cur = null; continue; }
      if (SETTINGS.includes(key.name)) {
        cur = null;
        if (key.name === 'theme') {
          const want = v.toLowerCase().replace(/[^a-z]/g, ''), k = Object.keys(THEMES).find(x => x === want || THEMES[x].name.toLowerCase().replace(/[^a-z]/g, '') === want);
          if (k) settings.theme = k; else if (v) remarks.push(t('There is no theme called “{name}”. You can choose one in the lesson.', { name: v.slice(0, 40) }));
        } else { const on = yes(v, null); if (on !== null) settings[key.name === 'together' ? 'mosaic' : 'rising'] = on; }
        continue;
      }
      if (key.name === 'board') { open = raw('board', v, { cats: [] }); cat = null; raws.push(open); cur = open; continue; }
      if (key.name === 'category') {
        if (!open) { open = raw('board', '', { cats: [] }); raws.push(open); }
        cat = { name: v, tiles: [] }; open.cats.push(cat); cur = null;
        continue;
      }
      const r = raw(key.name, v), pts = key.paren.match(/^\s*(\d{2,4})\s*(?:points?|pts)?\s*$/i);
      if (pts) r.sub.points = pts[1];
      add(r);
      continue;
    }
    if (!key && /^#{1,6}\s*\S/.test(line)) { // a heading: the lesson's name if it comes first, otherwise only a label
      const t = line.replace(/^#+\s*/, '').replace(/\s*#+$/, '').trim();
      mode = ''; cur = null;
      if (!raws.length && !title) title = t; else skipped.push(line);
      continue;
    }
    if (!key) {
      // on a board: "200: the question"
      const tm = cat && line.match(/^(\d{3,4})\s*(?:points?|pts)?\s*[:.)–—-]\s+(\S.*)$/i);
      if (tm) { const r = raw('choice', tm[2].trim()); r.sub.points = tm[1]; add(r); continue; }
      // a plain numbered list of questions: "1. …", "2. …"
      const nq = line.match(/^(\d{1,2})([.)])\s+(\S.*)$/);
      if (nq && (!cur || (cur.kind === 'clues' && afterGap && cur.sub.answer !== undefined) || (cur.numbered && cur.style === nq[2] && +nq[1] === cur.number + 1))) { add(raw('choice', nq[3].trim(), { numbered: true, number: +nq[1], style: nq[2] })); continue; }
    }
    if (!cur) { skipped.push(line); continue; }
    if (key) {
      const k = key.name, v = key.value;
      mode = '';
      if (k === 'heading') { if (!cur.head) cur.head = v; else if (v) cur.lines.push({ text: v }); }
      else if (k === 'body') { if (v) cur.lines.push({ text: v }); }
      else if (k === 'options') { for (const o of splitList(v)) cur.lines.push({ text: o }); }
      else {
        cur.sub[k] = cur.sub[k] ? cur.sub[k] + '\n' + v : v;
        if (k === 'notes' || k === 'translation' || k === 'arabic' || (k === 'answer' && !v)) mode = k;
      }
      continue;
    }
    if (mode === 'answer') { cur.sub.answer = line; mode = ''; continue; }
    if (mode) { cur.sub[mode] = cur.sub[mode] ? cur.sub[mode] + '\n' + line : line; continue; }
    if (cur.closed || cur.kind === 'board') { skipped.push(line); continue; }
    if (afterGap && chatter(line, i)) { cur.closed = true; skipped.push(line); continue; }
    cur.lines.push({ text: line, bold: boldAll });
  }

  const warnings = {}, blocks = [], used = raws.slice(0, MAX_BLOCKS);
  for (const r of used) {
    const notes = [], b = build(r, w => { if (!notes.includes(w)) notes.push(w); });
    if (!b) continue;
    blocks.push(b);
    if (notes.length) warnings[b.id] = notes.join(' ');
  }
  return { title: title.slice(0, 80), blocks, skipped, warnings, settings, remarks, more: raws.length - used.length };
}

// Which answer is the right one: the one marked in the text, else the one named on the ANSWER line.
function pickCorrect(opts, labels, marks, answer) {
  const marked = marks.map((on, i) => (on ? i : -1)).filter(i => i >= 0);
  if (marked.length === 1) return marked[0];
  const a = String((answer == null ? '' : answer)).replace(/^[*_\s]+|[*_\s.]+$/g, '');
  if (!a) return -1;
  const byText = t => { const n = normText(t); return n ? opts.findIndex(o => normText(o) === n) : -1; };
  const byLetter = L => { const k = labels.indexOf(L), i = k >= 0 ? k : labels.some(Boolean) ? -1 : L.charCodeAt(0) - 65; return i >= 0 && i < opts.length ? i : -1; };
  let i = byText(a);
  if (i >= 0) return i;
  let m = a.match(/^(?:(?:option|choice|answer)\s+)?\(?([A-Ha-h])\)?$/i);                 // "B", "(b)", "Option B"
  if (m) return byLetter(m[1].toUpperCase());
  m = a.match(/^\(?([A-Ha-h])(?:[.):]\s+|\s+[-–—]\s+)(.+)$/);                            // "B) Fajr", "B. Fajr", "B - Fajr"
  if (m) { i = byText(m[2]); return i >= 0 ? i : byLetter(m[1].toUpperCase()); }
  m = a.match(/^(\d{1,2})$/);
  if (m) return +m[1] >= 1 && +m[1] <= opts.length ? +m[1] - 1 : -1;
  const n = normText(a);
  const near = opts.map((o, k) => { const t = normText(o); return t && n && (t.includes(n) || n.includes(t)) ? k : -1; }).filter(k => k >= 0);
  return near.length === 1 ? near[0] : -1;
}

// "right", "on the left", or three numbers: how far from the left, how far down, how wide (in hundredths of the slide)
function readPlace(v) {
  const n = (String(v).match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (n.length >= 3) return cleanAt({ x: n[0], y: n[1], w: n[2] });
  const w = (String(v).toLowerCase().match(/left|right|middle|cent(?:er|re)|corner/) || [''])[0];
  return placeNamed(/^cent/.test(w) ? 'middle' : w);
}

function build(r, warn) {
  const sub = r.sub;
  let lines = r.lines.slice(), head = r.head || '', b;
  const make = type => (b = newBlock(type));
  const words = () => [head, ...lines.map(l => l.text)].filter(Boolean).join(' ');
  // too many: say so (said(n) is the sentence, with the number in it) and keep the first n
  const cut = (list, n, said) => { if (list.length > n) warn(said(n)); return list.slice(0, n); };
  const nAccepted = n => t('Only the first {n} accepted answers fit, so the rest were left out.', { n });
  const nAnswers = n => t('Only the first {n} answers fit, so the rest were left out.', { n });
  const noAnswer = () => warn(t('No answer was given, so it is set to True. Check it.'));
  // "QUESTION:" with the words on the next line
  if (!head && lines.length && !['order', 'ayah', 'hadith', 'board'].includes(r.kind) && !MARKER.test(lines[0].text) && !(r.kind === 'match' && pairOf(lines[0].text)[1])) head = lines.shift().text;

  switch (r.kind) {
    case 'title': make('title'); b.title = head.slice(0, 80); b.subtitle = (sub.subtitle || (lines[0] && lines[0].text) || '').slice(0, 140); break;
    case 'slide': make('slide'); b.heading = head.slice(0, 120); b.body = lines.map(l => bullet(l.text)).join('\n'); b.caption = (sub.caption || '').slice(0, 140); if (sub.picture) b.want = sub.picture.replace(/\s*\n\s*/g, ' ').slice(0, 140); if (sub.place) { const at = readPlace(sub.place); if (at) b.at = at; } break;
    case 'ayah': case 'hadith': {
      make('ayah'); b.kind = r.kind === 'hadith' ? 'hadith' : 'ayah';
      let ref = sub.reference || '';
      if (!ref && head && isArabic(head)) lines.unshift({ text: head }); else if (!ref) ref = head;
      if (!ref && lines.length && !isArabic(lines[0].text) && lines[0].text.length <= 60 && /\d/.test(lines[0].text)) ref = lines.shift().text;
      b.reference = ref.replace(/\s*\n\s*/g, ' ').slice(0, 120);
      // Arabic lines go to the Arabic box and the rest to the translation. The words themselves are not changed.
      b.arabic = [sub.arabic, ...lines.filter(l => isArabic(l.text)).map(l => l.text)].filter(Boolean).join('\n');
      b.translation = [sub.translation, ...lines.filter(l => !isArabic(l.text)).map(l => l.text)].filter(Boolean).join('\n');
      if (b.arabic || b.translation) warn(t('Check these words against a source you trust before you use them.'));
      break;
    }
    case 'choice': {
      // answers labelled "A: …"; a single such line under a question is its answer
      const colon = lines.map(l => l.text.match(/^([A-Ha-h])\s*[:：]\s+(.+)$/)), nColon = colon.filter(Boolean).length;
      if (nColon >= 2) lines = lines.map((l, i) => (colon[i] ? { ...l, text: `${colon[i][1].toUpperCase()}) ${colon[i][2]}` } : l));
      else if (nColon === 1 && lines.length === 1 && sub.answer === undefined) { sub.answer = colon[0][2]; lines = []; }
      let q = head, ans = sub.answer, mm;
      if (!lines.length && ans === undefined) { // the answer on the same line as the question
        if ((mm = q.match(/^(.*\S)\s*[([]\s*(true|false)\s*[)\]]\s*$/i)) || (mm = q.match(/^(.*[.?!])\s*(?:[-–—]\s*)?(true|false)\.?\s*$/i))) { q = mm[1].trim(); ans = mm[2]; }
        else if ((mm = q.match(/^(.*\?)\s*(?:a|ans|answer)\s*[:：]\s*(.+)$/i))) { q = mm[1].trim(); ans = mm[2]; }
        else if ((mm = q.match(/^(.*\?)\s*[([]\s*([^)\]]{1,60})\s*[)\]]\s*$/)) && !/[:：]|^hint\b/i.test(mm[2])) {
          q = mm[1].trim();
          if (/^\d+\s*(?:points?|pts|marks?)$/i.test(mm[2].trim())) sub.points = sub.points || mm[2]; else ans = mm[2];
        }
      }
      const boldOnes = lines.filter(l => l.bold).length;
      const all = lines.map(l => ({ text: opt(l.text).slice(0, 90), mark: RIGHT_END.test(l.text) || RIGHT_START.test(l.text) || (l.bold && boldOnes === 1), label: (l.text.match(LABEL) || [])[1] || '' })).filter(o => o.text);
      const opts = all.map(o => o.text), marks = all.map(o => o.mark), labels = all.map(o => o.label.toUpperCase());
      const a = String((ans == null ? '' : ans)).trim();
      if (opts.length === 2 && opts.every(o => /^(true|false)$/i.test(o)) && asBool(opts[0]) !== asBool(opts[1])) {
        const i = pickCorrect(opts, labels, marks, a);
        make('truefalse'); b.question = q;
        if (i < 0) { b.correct = true; noAnswer(); } else b.correct = asBool(opts[i]);
      } else if (!opts.length && /^(true|false)\b/i.test(a)) {
        make('truefalse'); b.question = q.replace(/^true\s+or\s+false\s*[:?.-]\s*/i, ''); b.correct = asBool(a);
      } else if (!opts.length && (a || /_{2,}/.test(q))) { // a question with a typed answer
        make('blank'); b.sentence = /_{2,}/.test(q) ? q.replace(/_{2,}/g, '___') : q + ' ___'; b.answers = cut(splitAnswers(a), ACCEPT_MAX, nAccepted).map(x => x.slice(0, 60));
      } else if (!opts.length) {
        make('short'); b.question = q;
      } else {
        make('choice'); b.question = q; b.options = pad(cut(opts, 6, nAnswers), 2, () => '');
        const i = pickCorrect(opts, labels, marks, a);
        b.correct = i < b.options.length ? i : -1;
      }
      break;
    }
    case 'truefalse': {
      // "- True" / "- False *" lines are the two answers, not part of the statement
      const isTF = l => /^(true|false)\b/i.test(opt(l.text));
      const optLines = lines.filter(isTF), rest = lines.filter(l => !isTF(l)).map(l => l.text);
      let q = [head, ...rest].filter(Boolean).join(' ').replace(/^true\s+or\s+false\s*[:?.-]\s*/i, ''), ans = sub.answer !== undefined ? asBool(sub.answer.trim()) : null;
      const tail = q.match(/^(.*\S)\s*[([]\s*(true|false)\s*[)\]]\s*$/i) || q.match(/^(.*[.?!])\s*(?:[-–—]\s*)?(true|false)\.?\s*$/i);
      if (tail) { q = tail[1].trim(); if (ans === null) ans = asBool(tail[2]); }
      if (ans === null) { const marked = optLines.filter(l => RIGHT_END.test(l.text) || RIGHT_START.test(l.text) || l.bold); if (marked.length === 1) ans = asBool(opt(marked[0].text)); }
      make('truefalse'); b.question = q;
      if (ans === null) { b.correct = true; noAnswer(); } else b.correct = ans;
      break;
    }
    case 'blank': {
      make('blank');
      let s = words().replace(/\[\s*blank\s*\]|\(\s*blank\s*\)|_{2,}/gi, '___'), ans = sub.answer;
      if (ans === undefined) { const mm = s.match(/^(.*\S)\s*[([]\s*(?:answer\s*[:：]\s*)?([^)\]]{1,60})\s*[)\]]\s*$/i); if (mm && /_{2,}/.test(mm[1])) { s = mm[1]; ans = mm[2]; } }
      b.answers = cut(splitAnswers(ans), ACCEPT_MAX, nAccepted).map(x => x.slice(0, 60));
      if (!/_{2,}/.test(s)) { // no gap was marked: put it where the answer stands in the sentence, else at the end
        const first = b.answers.find(Boolean);
        const at = first && !/\?\s*$/.test(s) ? s.search(new RegExp('(^|[^\\p{L}\\p{N}])' + reEsc(first) + '(?![\\p{L}\\p{N}])', 'iu')) : -1;
        if (at >= 0) { const from = s.toLowerCase().indexOf(first.toLowerCase(), at); s = s.slice(0, from) + '___' + s.slice(from + first.length); } else s += ' ___';
      }
      b.sentence = s;
      break;
    }
    case 'poll': make('poll'); b.question = head; b.options = pad(cut(lines.map(l => opt(l.text).slice(0, 90)).filter(Boolean), 6, n => t('Only the first {n} choices fit, so the rest were left out.', { n })), 2, () => ''); break;
    case 'short': make('short'); b.question = words(); break;
    case 'cloud': make('cloud'); b.question = words(); break;
    case 'clues': {
      make('clues');
      // "WHO AM I:" names the question itself; the words after the colon may be the question or the first clue
      let q = head, list = lines.map(l => opt(l.text).replace(/^clue\s*\d*\s*[:.)–-]\s*/i, '').trim()).filter(Boolean);
      if (q && !/\?/.test(q) && (list.length < 2 || q.length > 60)) { list.unshift(q); q = ''; }
      b.question = (q || 'Who am I?').slice(0, 120);
      b.clues = pad(cut(list, MAX_CLUES, n => t('Only the first {n} clues fit, so the rest were left out.', { n })).map(s => s.slice(0, 160)), 2, () => '');
      b.answers = cut(splitAnswers(sub.answer), ACCEPT_MAX, nAccepted).map(x => x.slice(0, 60)); if (!b.answers.length) b.answers = [''];
      break;
    }
    case 'memorise': {
      // Like AYAH: the line after the colon is the reference when the words follow underneath.
      // The words are kept exactly as written, line by line.
      make('memorise');
      const h = r.head || '', below = r.lines.map(l => l.text);
      let ref = sub.reference || '';
      if (!ref && h && !isArabic(h) && (below.length || (h.length <= 80 && (/\d/.test(h) || NAMED.test(h))))) ref = h; else if (h) below.unshift(h);
      b.reference = ref.replace(/\s*\n\s*/g, ' ').slice(0, 120);
      b.text = below.join('\n');
      b.translation = sub.translation || '';
      if (b.text) warn(t('Check these words against a source you trust before you use them.'));
      break;
    }
    case 'spot': make('spot'); b.question = words().slice(0, 300); b.want = (sub.picture || '').replace(/\s*\n\s*/g, ' ').slice(0, 140); break;
    case 'guess': {
      make('guess');
      let q = words(), a = sub.answer;
      if (a === undefined) { const mm = q.match(/^(.*\?)\s*[([]\s*([^)\]]*\d[^)\]]*)\s*[)\]]\s*$/); if (mm) { q = mm[1].trim(); a = mm[2]; } }
      a = String((a == null ? '' : a)).replace(/(\d),(?=\d{3}\b)/g, '$1');
      const n = a.match(/-?\d+(?:\.\d+)?/);
      b.question = q; b.answer = n ? n[0].slice(0, 12) : '';
      b.unit = (sub.unit || (n ? a.slice(n.index + n[0].length) : '')).replace(/[().,;:]/g, ' ').trim().split(/\s+/).slice(0, 2).join(' ').slice(0, 20).trim();
      break;
    }
    case 'match': {
      make('match'); b.question = head || 'Match each one to its partner.';
      const pairs = lines.map(l => pairOf(bare(l.text))).filter(p => p[0]);
      b.pairs = pad(cut(pairs, 6, n => t('Only the first {n} pairs fit, so the rest were left out.', { n })).map(([x, y]) => ({ a: x.slice(0, 60), b: y.slice(0, 60) })), 2, () => ({ a: '', b: '' }));
      break;
    }
    case 'order': {
      make('order'); b.question = head || 'Put these in the right order.';
      let items = lines.map(l => opt(l.text)).filter(Boolean);
      // An ANSWER line gives the right order, by the items' own words, letters or numbers.
      const given = sub.answer ? sub.answer.split(/\s*(?:,|;|>|→|->|=>)\s*/).map(s => bare(s).replace(/[.\s]+$/, '')).filter(Boolean) : [];
      if (given.length >= 3 && !items.length) items = given;
      else if (given.length) {
        const idx = given.map(g => (/^[A-Ha-h]$/.test(g) ? g.toUpperCase().charCodeAt(0) - 65 : /^\d{1,2}$/.test(g) ? +g - 1 : -1));
        const byWords = given.map(g => items.findIndex(it => normText(it) === normText(g)));
        const whole = list => list.length === items.length && list.every(k => k >= 0 && k < items.length) && new Set(list).size === items.length;
        if (whole(byWords)) items = byWords.map(k => items[k]);
        else if (whole(idx)) items = idx.map(k => items[k]);
        else warn(t('The ANSWER line could not be matched to the items. Check that they are in the right order.'));
      }
      b.items = pad(cut(items, 6, n => t('Only the first {n} items fit, so the rest were left out.', { n })).map(s => s.slice(0, 60)), 3, () => '');
      break;
    }
    case 'top': {
      make('top'); b.question = head;
      let rows = lines.map(l => {
        let s = bare(l.text), alts = '', points = null;
        const al = s.match(/\(\s*(?:also|or|accept|alt|alts|aka)\s*:?\s*([^)]*)\)/i);
        if (al) { alts = al[1].trim(); s = s.replace(al[0], ' ').trim(); }
        const pt = s.match(/\(\s*(\d{1,3})\s*(?:points?|pts)?\s*\)\s*$/i) || s.match(/\s+[-–—:]\s*(\d{1,3})\s*(?:points?|pts)?\s*$/i) || s.match(/\s(\d{1,3})\s*(?:points?|pts)\s*$/i);
        if (pt) { points = Math.min(500, +pt[1]); s = s.slice(0, pt.index); }
        return { text: s.replace(/^[*_]+|[*_]+$/g, '').trim().slice(0, 60), alts: alts.slice(0, 120), points };
      }).filter(x => x.text);
      rows = cut(rows, 8, nAnswers);
      const given = rows.some(x => x.points !== null), n = rows.length;
      rows.forEach((x, i) => { if (x.points === null) x.points = given ? 20 : Math.max(10, 10 * (Math.min(n, 5) - i)); });
      if (n) b.answers = pad(rows, 2, () => newTopAnswer(10));
      if (yes(sub.turns, false)) b.turns = true;
      b.guesses = sub.guesses ? clamp(sub.guesses, 1, 8, 3) : n >= 4 ? 3 : Math.max(1, n - 1);
      break;
    }
    case 'buzzer': make('buzzer'); buzzerRead(b, head, lines.map(l => l.text), sub, warn); if (yes(sub.showq, true) === false) b.showQ = false; if (yes(sub.showa, true) === false) b.showA = false; break;
    case 'board': {
      make('board'); b.title = (head || 'Question Board').slice(0, 60);
      const cats = cut(r.cats.filter(c => c.tiles.length || c.name), 6, n => t('Only the first {n} categories fit, so the rest were left out.', { n }));
      if (cats.length) b.cats = cats.map(c => ({
        name: c.name.slice(0, 28),
        tiles: cut(c.tiles, 5, n => (c.name ? t('Only the first {n} questions in {name} fit, so the rest were left out.', { n, name: c.name }) : t('Only the first {n} questions in a category fit, so the rest were left out.', { n }))).map((tile, i) => {
          let x = build(tile, warn);
          if (!TILE_TYPES.includes(x.type)) x = { ...newBlock('blank'), id: x.id, sentence: `${x.question || ''} ___`.trim(), notes: x.notes || '' }; // a board question needs an answer
          x.points = tile.sub.points ? clamp(tile.sub.points, 0, 1000, (i + 1) * 100) : (i + 1) * 100;
          return x;
        }),
      }));
      break;
    }
    default: return null;
  }
  b.notes = (sub.notes || '').trim();
  if ('listen' in b) b.listen = (sub.listen || '').replace(/\s*\n\s*/g, ' ').slice(0, 140);
  if (sub.points && 'points' in b) b.points = clamp(sub.points, 0, 1000, b.points);
  if (sub.seconds && 'seconds' in b) b.seconds = secs(sub.seconds, 0, 600, b.seconds);
  if (sub.discuss && 'discuss' in b) b.discuss = secs(sub.discuss, 0, b.type === 'top' ? 180 : 120, b.discuss);
  return b;
}

// ---------- ready outlines: the same text format, with words to replace ----------

export const OUTLINES = [
  { name: 'A normal week', text: `LESSON: Name of this week's lesson

TITLE: Name of this week's lesson
SUBTITLE: One line that says what it is about

POLL: An opening question with no wrong answer, to get every team talking
- First choice
- Second choice
- Third choice

SLIDE: Your first teaching point
- A short point
- Another short point
LISTEN FOR: A question for teams to listen for while you speak
NOTES: What you want to say here. Only you see this.

AYAH: Surah name and ayah number
LISTEN FOR: What does this ayah ask us to do?

QUESTION: A question about what you just taught
A) A wrong answer
B) The right answer *
C) A wrong answer
D) A wrong answer

SLIDE: Your second teaching point
- A short point
- Another short point

TRUE OR FALSE: A statement that is either true or false
ANSWER: False

FILL IN: A sentence with ___ in place of the missing word
ANSWER: word

SHORT ANSWER: A question that asks teams how this applies to their own week

SLIDE: This week
- One thing to try before next week
` },
  { name: 'A game week', text: `LESSON: Game week

TITLE: Game week
SUBTITLE: What the games will cover

GUESS: A question whose answer is a number
ANSWER: 100

TOP ANSWERS: A question that has several right answers
- First answer
- Second answer
- Third answer
- Fourth answer
GUESSES: 3

MATCH: Match each one to its partner
First item = Its partner
Second item = Its partner
Third item = Its partner
Fourth item = Its partner

ORDER: Put these in the right order
1. Comes first
2. Comes second
3. Comes third
4. Comes last

BOARD: Question Board

CATEGORY: First category
QUESTION: An easy question, for 100 points
ANSWER: its answer
QUESTION: A harder question, for 200 points
A) A wrong answer
B) The right answer *
C) A wrong answer
TRUE OR FALSE: A hard statement, for 300 points
ANSWER: True

CATEGORY: Second category
QUESTION: An easy question, for 100 points
ANSWER: its answer
QUESTION: A harder question, for 200 points
ANSWER: its answer
QUESTION: The hardest question, for 300 points
ANSWER: its answer

SHORT ANSWER: What will you remember from today?

SLIDE: Well played
- The final scores are next
` },
  { name: 'A story', text: `LESSON: The story of ...

TITLE: The story of ...
SUBTITLE: Where and when it happened

SLIDE: How the story begins
- Who it is about
- What was happening
LISTEN FOR: What was the hardest part for them?

QUESTION: A question about the beginning of the story
A) A wrong answer
B) The right answer *
C) A wrong answer

SLIDE: What happened next
- The turning point
LISTEN FOR: What would you have done?

ORDER: Put the events of the story in order
1. The first event
2. The second event
3. The third event
4. The last event

AYAH: Surah name and ayah number
LISTEN FOR: Which part of the story is this about?

SHORT ANSWER: What is one lesson from this story for your own life?

SLIDE: This week
- One thing to do because of this story
` },
  { name: 'Only questions', text: `1. A question with choices?
a) A wrong answer
b) The right answer *
c) A wrong answer

2. A question with one short answer?
Answer: the answer

3. A statement that is true or false.
Answer: True

4. A question for teams to answer in their own words?
` },
];

// An outline's name as the teacher reads it (its text stays in English: it is the lesson format).
const outlineName = x => (x.name === 'A normal week' ? t('A normal week') : x.name === 'A game week' ? t('A game week') : x.name === 'A story' ? t('A story') : x.name === 'Only questions' ? t('Only questions') : x.name);

// The instructions for a helper are in lesson-help.js. Copying falls back to a box to copy from by hand.
export function copyOut(o, key, text) {
  const done = () => { o[key] = true; setTimeout(() => { o[key] = false; invalidate(); }, 3000); };
  try { return navigator.clipboard.writeText(text).then(done, () => { o.byHand = text; }); } catch { o.byHand = text; }
}
export async function pasteIn(o) {
  o.noPaste = false;
  try { const v = await navigator.clipboard.readText(); if (v.trim()) o.text = v; else o.noPaste = true; } catch { o.noPaste = true; }
}
// One line that shows how a block was read: the answer that was taken as correct, how many items, and so on.
function detail(b) {
  switch (b.type) {
    case 'title': return b.subtitle || '';
    case 'slide': { const n = String(b.body || '').split('\n').filter(s => s.trim()).length; return [n ? tn(n, '{n} point', '{n} points') : '', b.listen ? t('listen for') : '', b.want ? t('picture to add: {what}', { what: b.want }) : '', b.notes ? t('notes') : ''].filter(Boolean).join(', '); }
    case 'ayah': return b.arabic && b.translation ? t('With Arabic and translation') : b.arabic ? t('With Arabic') : b.translation ? t('With translation') : t('Reference only');
    case 'choice': { const o = cleanOptions(b), c = o.find(x => x.i === (b.correct | 0)); return c ? tn(o.length, '{n} answer. Correct: {text}', '{n} answers. Correct: {text}', { text: c.text }) : tn(o.length, '{n} answer', '{n} answers'); }
    case 'truefalse': return b.correct ? t('Answer: True') : t('Answer: False');
    case 'blank': { const a = arr(b.answers).filter(x => String(x).trim()); return a.length ? t('Answer: {answer}', { answer: a.join(t(', or ')) }) : ''; }
    case 'clues': return tn(cleanClues(b).length, '{n} clue. Answer: {answer}', '{n} clues. Answer: {answer}', { answer: arr(b.answers).filter(x => String(x).trim()).join(t(', or ')) });
    case 'spot': return b.want ? t('Picture to add: {what}. Then tap the right place on it', { what: b.want }) : t('Picture to add. Then tap the right place on it');
    case 'guess': return b.answer ? t('Answer: {answer}', { answer: `${b.answer}${b.unit ? ' ' + b.unit : ''}` }) : '';
    case 'match': return cleanPairs(b).map(p => `${p.a} = ${p.b}`).join(', ');
    case 'order': return cleanItems(b).join(t(', then '));
    case 'poll': return cleanOptions(b).map(o => o.text).join(', ');
    case 'top': return `${tn(topAnswers(b).length, '{n} answer', '{n} answers')}, ${tn(b.guesses, '{n} guess each', '{n} guesses each')}`;
    case 'cloud': return +b.points ? t('{n} points for taking part', { n: b.points }) : t('No points');
    case 'memorise': { const n = String(b.text).split(/\s+/).filter(Boolean).length; return !b.text ? t('Words not pasted yet') : b.translation ? tn(n, '{n} word, with translation', '{n} words, with translation') : tn(n, '{n} word', '{n} words'); }
    case 'buzzer': return buzzerDetail(b);
    case 'board': { const cats = arr(b.cats); return `${tn(cats.length, '{n} category', '{n} categories')}, ${tn(cats.reduce((n, c) => n + arr(c.tiles).length, 0), '{n} question', '{n} questions')}`; }
    default: return '';
  }
}

// On a board, every question with the answer that was read for it.
const tileLines = b => (b.type !== 'board' ? [] : arr(b.cats).flatMap(c => arr(c.tiles).map(x =>
  html`<small class="det sub">${c.name ? html`<span dir="auto">${c.name}</span>` : t('No name')} ${+x.points || 0}: ${summary(x) ? html`<span dir="auto">${summary(x)}</span>` : t('No question')} ${problems(x).length ? html`<i class="why">${problems(x).join(' ')}</i>` : `(${detail(x)})`}</small>`)));

const row = (b, why, more) => html`<div class="bl" data-key="${b.id}">
  <span class="bl-ic ${SPEAK.includes(b.type) ? '' : 'play'}">${icon(TYPES[b.type].icon)}</span>
  <span class="bl-t"><b>${b.type === 'ayah' && b.kind === 'hadith' ? t('Hadith') : typeLabel(b.type)}</b>${summary(b) ? html`<small dir="auto">${summary(b)}</small>` : html`<small>${t('Empty')}</small>`}${more ? html`<small class="det">${more}</small>` : ''}${more ? tileLines(b) : ''}${why ? html`<small class="why">${why}</small>` : ''}</span>
</div>`;

// The first lines that were not understood, quoted, for the sheet.
const skippedList = list => list.slice(0, 3).map(s => `“${s.length > 40 ? s.slice(0, 40) + '…' : s}”`).join(', ');

// The sheet for pasting, in three steps: what the helper should write, what it wrote, and how it was read.
// o: { text, topic, age, size, extra }. onAdd gets what was read.
export function pasteSheet(o, { heading, addLabel, onAdd, onClose, keepsLook }) {
  const r = parseLesson(o.text), n = r.blocks.length;
  const why = b => [r.warnings[b.id], ...problems(b)].filter(Boolean).join(' ');
  const bad = r.blocks.map((b, i) => ({ b, n: i + 1, why: why(b) })).filter(x => x.why);
  // what a helper could put right: not the words of an ayah or hadith, which are yours to paste (the kind stays English: it is the
  // keyword the helper writes)
  const fixes = bad.filter(x => !['ayah', 'memorise'].includes(x.b.type)).map(x => ({ n: x.n, kind: TYPES[x.b.type].label.toUpperCase(), what: summary(x.b).slice(0, 60), why: x.why }));
  const left = r.skipped.length, games = r.blocks.filter(b => !SPEAK.includes(b.type)).length;
  const step = (k, title, more) => html`<div class="pl-h"><i>${k}</i><b>${title}</b>${more || ''}</div>`;
  const line = (key, label, ph, max) => html`<label class="fld"><span class="fld-l">${label}</span><input type="text" dir="auto" maxlength="${max}" placeholder="${ph}" value="${o[key] || ''}" data-oninput="${e => { o[key] = e.target.value; }}"></label>`;
  return html`<div class="modal mid" data-onclick="${e => { if (e.target.classList.contains('modal')) onClose(); }}">
    <div class="sheet xwide quick">${closeX(onClose)}
      <h2>${heading}</h2>
      <section class="pl-step">
        ${step(1, t('Ask a helper to write it'))}
        <p class="fld-h">${t('Fill this in and press Copy. Then paste it into any AI chat. It explains every kind of slide, question and game to the AI.')}</p>
        <div class="pl-ask">${line('topic', t('Topic'), t('For example: Being honest'), 160)}${line('age', t('Age'), t('12 to 16'), 30)}
          <label class="fld"><span class="fld-l">${t('Length')}</span><select aria-label="${t('Length')}" data-onchange="${e => { o.size = e.target.value; }}">${SIZES.map(([k]) => html`<option value="${k}" ${(o.size || 'normal') === k ? 'selected' : ''}>${sizeName(k)}</option>`)}</select></label>
          ${line('extra', t('Anything else'), t('For example: include a question board'), 300)}</div>
        <button type="button" class="btn primary" data-onclick="${() => copyOut(o, 'copied', helperText(o))}">${icon(o.copied ? 'check' : 'copy')} ${o.copied ? t('Copied. Now paste it into the AI chat') : t('Copy the instructions')}</button>
        ${o.byHand ? html`<label class="fld"><span class="fld-l">${t('Select all of this and copy it')}</span><textarea class="quick-help" readonly rows="6">${o.byHand}</textarea></label>` : ''}
      </section>
      <div class="quick-cols">
        <section class="pl-step">
          ${step(2, t('Paste what it wrote'), html`<button type="button" class="btn sm" data-onclick="${() => pasteIn(o)}">${icon('download')} ${t('Paste')}</button>${o.text ? html`<button type="button" class="btn sm ghost" data-onclick="${() => { o.text = ''; }}">${t('Clear')}</button>` : ''}`)}
          ${o.noPaste ? html`<p class="fld-h">${t('Click in the box and press Ctrl+V (on a phone: hold your finger on it and choose Paste).')}</p>` : ''}
          <textarea class="quick-text" spellcheck="false" dir="auto" aria-label="${t('The lesson as text')}" placeholder="QUESTION: Which prayer comes first in the day?&#10;A) Dhuhr&#10;B) Fajr *&#10;C) Isha" data-oninput="${e => { o.text = e.target.value; }}">${o.text}</textarea>
          <details class="pl-own" data-key="own"><summary>${t('Or write it yourself from an outline')}</summary>
            <div class="quick-row">${OUTLINES.map(x => html`<button type="button" class="btn sm" data-onclick="${() => { o.text = x.text; }}">${outlineName(x)}</button>`)}</div></details>
        </section>
        <section class="pl-step">
          ${step(3, n ? t('Check it: {list}', { list: [tn(n, '{n} part', '{n} parts'), tn(games, '{n} game', '{n} games'), bad.length ? t('{n} to look at', { n: bad.length }) : ''].filter(Boolean).join(', ') }) : t('Check it'))}
          <div class="quick-out">
            ${r.title ? html`<p class="quick-name">${t('Lesson name:')} <b dir="auto">${r.title}</b></p>` : ''}
            ${!keepsLook && (r.settings.theme || r.settings.mosaic) ? html`<p class="quick-name">${r.settings.theme ? html`${t('Theme:')} <b>${THEMES[r.settings.theme].name}</b>` : ''}${r.settings.theme && r.settings.mosaic ? ' · ' : ''}${r.settings.mosaic ? t('Play together: one shared mosaic') : ''}</p>` : ''}
            ${r.remarks.map(x => html`<p class="quick-empty">${x}</p>`)}
            ${n ? r.blocks.map(b => row(b, why(b), detail(b))) : html`<p class="quick-empty">${t('Nothing yet. The parts of the lesson appear here, so you can check that each one was read the right way.')}</p>`}
            ${r.more ? html`<p class="quick-empty">${t('Only the first {n} parts were read. Paste the rest afterwards.', { n: MAX_BLOCKS })}</p>` : ''}
            ${left ? html`<p class="quick-empty">${left > 3 ? tn(left, '{n} line was not understood and is left out: {lines} and more.', '{n} lines were not understood and are left out: {lines} and more.', { lines: skippedList(r.skipped) })
              : tn(left, '{n} line was not understood and is left out: {lines}.', '{n} lines were not understood and are left out: {lines}.', { lines: skippedList(r.skipped) })}</p>` : ''}
          </div>
          ${fixes.length ? html`<button type="button" class="btn sm" data-onclick="${() => copyOut(o, 'copiedFix', fixText(fixes))}">${icon(o.copiedFix ? 'check' : 'copy')} ${o.copiedFix ? t('Copied. Send it to the helper') : t('Copy what the helper should fix')}</button>` : ''}
        </section>
      </div>
      <p class="notice">${t('Read everything yourself before you use it: an AI can get facts and references wrong. Paste the words of an ayah or hadith yourself, from a source you trust.')}</p>
      <div class="sheet-btns"><button class="btn" data-onclick="${onClose}">${t('Cancel')}</button>
        <button class="btn primary" ${n ? '' : 'disabled'} data-onclick="${() => onAdd(r)}">${icon('plus')} ${addLabel(n)}</button></div>
    </div>
  </div>`;
}
// ---------- reusing blocks from another lesson ----------

// A recap is up to four finished, marked questions of a lesson (a Question Board's questions count too).
// Once that lesson has been run, they are the ones the teams found hardest; before that, the first four.
export function recapOf(lesson, sessions) {
  const pool = [];
  for (const b of arr(lesson && lesson.blocks)) {
    if (b.type === 'board') for (const c of arr(b.cats)) for (const t of arr(c.tiles)) pool.push(t);
    else pool.push(b);
  }
  const good = pool.filter(b => isGraded(b) && !problems(b).length);
  const hard = hardest(arr(sessions), lesson ? lesson.id : ''), known = good.some(b => b.id in hard);
  if (!known) return { blocks: good.slice(0, 4), known };
  const picked = good.map((b, i) => ({ b, i, s: b.id in hard ? hard[b.id] : 2 })).sort((x, y) => x.s - y.s || x.i - y.i).slice(0, 4);
  return { blocks: picked.sort((x, y) => x.i - y.i).map(x => x.b), known };
}

// o: { lessons (undefined while loading), sessions (past halaqahs, if any), from, ticked: {} }.
// onAdd gets the chosen blocks (copy them before use).
export function reuseSheet(o, { currentId, onAdd, onClose }) {
  const others = o.lessons ? Object.values(o.lessons).filter(l => l && l.id !== currentId && arr(l.blocks).length).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)) : null;
  const from = others && (others.find(l => l.id === o.from) || others[0]);
  const blocks = from ? arr(from.blocks) : [];
  const ticked = blocks.filter(b => o.ticked[b.id]);
  const { blocks: recap, known } = recapOf(from, o.sessions);
  const addRecap = () => onAdd([{ ...newBlock('title'), title: 'Recap', subtitle: from.title || '' }, ...recap]);
  return html`<div class="modal mid" data-onclick="${e => { if (e.target.classList.contains('modal')) onClose(); }}">
    <div class="sheet wide quick">${closeX(onClose)}
      <h2>${t('Reuse from another lesson')}</h2>
      ${others === null ? html`<div class="center"><div class="spinner"></div></div>`
        : !others.length ? html`<p class="quick-empty">${t('There is no other lesson to copy from yet.')}</p>`
        : html`
        <label class="fld"><span class="fld-l">${t('Lesson')}</span><select aria-label="${t('Lesson')}" data-onchange="${e => { o.from = e.target.value; o.ticked = {}; }}">
          ${others.map(l => html`<option value="${l.id}" dir="auto" ${l.id === from.id ? 'selected' : ''}>${l.title || t('Untitled lesson')}</option>`)}</select></label>
        <div class="quick-list">${blocks.map(b => html`<label class="check" data-key="${b.id}"><input type="checkbox" ${o.ticked[b.id] ? 'checked' : ''} data-onchange="${e => { o.ticked[b.id] = e.target.checked; }}">${row(b, '', '')}</label>`)}</div>
        <p class="fld-h">${t('Copies are added after the part you have selected. The other lesson is not changed.')}
          ${!recap.length ? '' : known ? tn(recap.length, 'A recap is a Recap title and the question the teams found hardest when this lesson was run.', 'A recap is a Recap title and the {n} questions the teams found hardest when this lesson was run.')
            : tn(recap.length, 'A recap is a Recap title and the first marked question of that lesson.', 'A recap is a Recap title and the first {n} marked questions of that lesson.')}</p>`}
      ${from ? html`<div class="sheet-btns qk-two"><button class="btn" ${recap.length ? '' : 'disabled'} data-onclick="${addRecap}">${known ? tn(recap.length, 'Add a recap ({n} hardest question)', 'Add a recap ({n} hardest questions)') : tn(recap.length, 'Add a recap ({n} question)', 'Add a recap ({n} questions)')}</button>
        <button class="btn primary" ${ticked.length ? '' : 'disabled'} data-onclick="${() => onAdd(ticked)}">${icon('plus')} ${ticked.length ? tn(ticked.length, 'Add the ticked part ({n})', 'Add the ticked parts ({n})') : t('Add the ticked parts')}</button></div>` : ''}
    </div>
  </div>`;
}
