// The weekly planner's plain parts: the kinds of goal, the starter good deeds, a new week's id,
// and the "Paste the week" reader. The teacher's page (view-class.js) draws and saves them.
//
// A goal, as it is kept in classroom/goals/GID (see hub-brief.md for the whole layout):
//   { k: 'do'|'write'|'game'|'mem', title, w, at, open, pos, times ('do'), detail, g + data ('game'), text ('mem') }
import { gameById } from './games/index.js';
import { rid } from './ui.js';
import { tl } from './i18n-lead.js';
// Words: what only a teacher reads (the problems, the paste example) goes through tl(), into the lead pack (i18n-lead.js); the
// student's phone loads this file too and never shows them. The kinds' labels, the game's name in kindLabel(), the starter good deeds
// and the titles a goal gets when none is typed stay English: they are saved, or looked up in English by nm() (class-words.js).

export const MAX = { title: 120, detail: 300, text: 1500, data: 6500, reward: 160, notice: 400, reply: 600 };

export const GOAL_KINDS = {
  do: { label: 'Good deed', icon: 'check' },
  write: { label: 'Short answer', icon: 'chat' },
  game: { label: 'Game', icon: 'grid' },
  mem: { label: 'Memorise', icon: 'book' },
};
export const kindLabel = g => (g.k === 'game' ? (gameById(g.g) || { name: 'Game' }).name : (GOAL_KINDS[g.k] || GOAL_KINDS.do).label);

// Good deeds to tap: [title, times this week]. One-off deeds are once a week.
export const STARTERS = [
  ['Recite Qur’an for 30 minutes', 5],
  ['Pray all five prayers on time', 5],
  ['Pray 2 rak’ah of duha', 5],
  ['Read the meaning of one ayah', 5],
  ['Morning and evening adhkar', 5],
  ['Help at home without being asked', 5],
  ['Call or visit a relative', 1],
  ['Give something in charity, even a little', 1],
  ['Make du’a for someone else', 5],
];
// The good deeds to tap when a week's goals are set: the teacher's own list, or the first one (week.js). [title, times this week]
export const DEEDS = 30;
export const deedsOf = set => { const l = Object.values((set && set.deeds) || {}).filter(x => x && typeof x.t === 'string' && x.t.trim()).map(x => [x.t.trim().slice(0, 120), Math.max(1, Math.min(7, Math.round(+x.n) || 1))]); return l.length ? l : STARTERS; };

const one = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
export const cut = (s, n) => one(s).slice(0, n);
export const clampTimes = n => Math.max(1, Math.min(7, Math.round(+n) || 1));
export const sameTitle = (a, b) => one(a).toLowerCase().replace(/[’']/g, "'") === one(b).toLowerCase().replace(/[’']/g, "'");

// A week's id: the date it started and a few letters (at most 24 characters).
export function newWeekId(now = Date.now()) {
  const d = new Date(now), p = n => String(n).padStart(2, '0');
  return `w${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${rid().slice(0, 4)}`;
}

// The parts of a goal that depend on its kind (the rest, w/at/open/pos, is added when it is saved).
export const doGoal = (title, times) => ({ k: 'do', title: cut(title, MAX.title), times: clampTimes(times) });
export function writeGoal(question, more) {
  const q = cut(question, MAX.title), d = String(more || '').trim().slice(0, MAX.detail);
  return d ? { k: 'write', title: q, detail: d } : { k: 'write', title: q };
}
export const gameGoal = (gid, title, data) => ({ k: 'game', g: gid, title: cut(title, MAX.title) || (gameById(gid) || {}).name || 'Game', data: JSON.stringify(data) });
// The passage is kept exactly as it was pasted (only blank lines at its very start and end go).
export const memGoal = (title, text) => ({ k: 'mem', title: cut(title, MAX.title) || 'Memorise this', text: String(text || '').replace(/^\s*\n/, '').replace(/\n\s*$/, '').slice(0, MAX.text) });

export function gameData(goal) { try { return JSON.parse(goal.data || 'null'); } catch { return null; } }

// What is still missing before a goal can be added: '' or a sentence.
export function goalProblem(x) {
  if (!one(x.title)) return x.k === 'write' ? tl('Write the question.') : tl('Give it a title.');
  if (x.k === 'mem' && !String(x.text || '').trim()) return tl('Paste the passage to memorise.');
  if (x.k === 'game') {
    const G = gameById(x.g), data = gameData(x);
    if (!G || !data) return tl('Choose a game.');
    const why = G.check(data);
    if (why) return why;
    if (x.data.length > MAX.data) return tl('This game is too long to save. Make it a little shorter.');
  }
  return '';
}

// ---------- "Paste the week" ----------
// One line per good deed or question, a block per game or passage:
//   DO 5: Recite Qur'an for 30 minutes     (5 times this week; "DO:" alone is once)
//   WRITE: What did you learn about patience?
//   QUIZ: The five pillars                  (then the game's own lines; MATCH, ORDER, GAPS, BASKETS, UNSCRAMBLE too)
//   MEMORISE: This week's passage           (then the passage, exactly as it should be shown)
//   REWARD: ...    NOTICE: ...
const GAME_WORDS = { quiz: 'quiz', match: 'match', pairs: 'match', order: 'order', gaps: 'gaps', gap: 'gaps', baskets: 'baskets', basket: 'baskets', unscramble: 'unscramble' };
const WORDS = /^\s*([A-Za-z]+)(?:\s*(\d+)(?:\s*(?:x|times?))?)?\s*:\s*(.*)$/;
const kindOf = w => {
  w = w.toLowerCase();
  if (w === 'do' || w === 'deed') return 'do';
  if (w === 'write' || w === 'question' || w === 'ask') return 'write';
  if (w === 'memorise' || w === 'memorize' || w === 'mem') return 'mem';
  if (w === 'reward') return 'reward';
  if (w === 'notice' || w === 'news') return 'notice';
  return GAME_WORDS[w] ? 'game:' + GAME_WORDS[w] : '';
};

// The example of "Paste a list": the words that start a line stay English (parseWeek reads them so), the rest in the teacher's language.
export const pasteExample = () => [
  'DO 5: ' + tl('Recite Qur’an for 30 minutes'),
  'DO: ' + tl('Pray 2 rak’ah of duha'),
  'WRITE: ' + tl('What did you learn about patience?'),
  'QUIZ: ' + tl('The five pillars'),
  tl('How many pillars of Islam are there?'),
  '* ' + tl('Five'),
  tl('Four'),
  'MATCH: ' + tl('Words of the week'),
  'Sabr = ' + tl('Patience'),
  'Shukr = ' + tl('Thankfulness'),
  'REWARD: ' + tl('Sweets at the next halaqah'),
  'NOTICE: ' + tl('No halaqah next Friday.'),
].join('\n');

// -> { goals: [goal parts], reward, notice, problems: ['line 4: ...'] }. reward/notice are null when not given.
export function parseWeek(text) {
  const rows = String(text || '').split(/\r?\n/), goals = [], problems = [];
  let reward = null, notice = null, block = null;
  const close = () => {
    if (!block) return;
    const b = block; block = null;
    while (b.lines.length && !b.lines[b.lines.length - 1].trim()) b.lines.pop();
    if (b.kind === 'mem') {
      const x = memGoal(b.title, b.lines.join('\n'));
      if (!x.text.trim()) problems.push(tl('line {n}: paste the passage on the lines under {word}.', { n: b.at, word: 'MEMORISE' }));
      else goals.push(x);
      return;
    }
    const G = gameById(b.g), r = G.parse(b.lines.join('\n'), b.at);      // its lines are counted on from the line that names the game
    for (const p of r.problems || []) problems.push(String(p));
    const why = G.check(r.data);
    if (why) { problems.push(tl('line {n}: {game} “{title}”: {why} It was left out.', { n: b.at, game: G.label, title: b.title || G.label, why })); return; }
    goals.push(gameGoal(b.g, b.title || G.name, r.data));
  };
  rows.forEach((line, i) => {
    const n = i + 1, m = line.match(WORDS), kind = m ? kindOf(m[1]) : '';
    if (!kind) {
      if (block) block.lines.push(line);
      else if (line.trim()) problems.push(tl('line {n}: “{text}” was left out. Start the line with {a}, {b}, {c} or {d}, or with a game such as {e}.', { n, text: cut(line, 40), a: 'DO:', b: 'WRITE:', c: 'REWARD:', d: 'NOTICE:', e: 'QUIZ:' }));
      return;
    }
    close();
    const rest = m[3].trim(), num = m[2];
    if (num && kind !== 'do') problems.push(tl('line {n}: a number only goes after {word}.', { n, word: 'DO' }));
    if (kind === 'do') {
      if (!rest) { problems.push(tl('line {n}: write the good deed after {word}.', { n, word: 'DO:' })); return; }
      const t = num ? +num : 1;
      if (t > 7) problems.push(tl('line {n}: at most 7 times a week, so it is set to 7.', { n }));
      goals.push(doGoal(rest, t));
    } else if (kind === 'write') {
      if (!rest) problems.push(tl('line {n}: write the question after {word}.', { n, word: 'WRITE:' })); else goals.push(writeGoal(rest));
    } else if (kind === 'reward') reward = cut(rest, MAX.reward);
    else if (kind === 'notice') notice = String(rest).slice(0, MAX.notice);
    else if (kind === 'mem') block = { kind: 'mem', title: rest, lines: [], at: n };
    else block = { kind: 'game', g: kind.slice(5), title: rest, lines: [], at: n };
  });
  close();
  return { goals, reward, notice, problems };
}
