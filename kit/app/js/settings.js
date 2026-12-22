// The teacher's settings for the whole site, kept at classroom/set (the gardens' sky, prayer times and so on
// are at classroom/garden). Only what differs from the first value is saved, so an empty record means
// "as it always was". The page is view-settings.js; who may write is in database.rules.json, which also
// holds the doors `join`, `ask`, `make` and `visit` shut when they are off.
import { db } from './db.js';
import { setPace, setWorth } from './blocks.js';
import { t, lang, dirOf } from './i18n.js';

export const SET = 'classroom/set';
// Switches for students and their gardens. Missing = on.
export const SWITCHES = ['join', 'ask', 'make', 'visit', 'own', 'qotd', 'album', 'lake', 'seeds'];
export const isOn = (set, k) => !(set && set[k] === false);

// How a new lesson and a new halaqah start out. Each can still be changed in the lesson or on the day.
export const LESSON = { theme: 'andalus', rising: true, mosaic: false, approve: true, solo: false, slides: false, auto: true, buzz: true, pace: 'usual', points: 100, rise: 10, bonus: 'usual' };
export const BONUS = { small: [10, 25, 50], usual: [25, 50, 100], big: [50, 100, 200] };      // the remote's buttons for points by hand

// The teacher's own words: while teams join, and at the end. '' = the site's own.
export const WORDS = { hi: 80, bye: 120 }, BYE = 'Jazakum Allahu khayran. See you next week.';
const said = (set, k) => (set && typeof set[k] === 'string' ? set[k].trim().slice(0, WORDS[k]) : '');
// byes: the closing words in other languages, { LANG: text } (bye-say.js): only with closing words of the teacher's own.
const byesOf = set => { const v = said(set, 'bye') && set.byes, out = {}; if (v && typeof v === 'object') for (const c of Object.keys(v)) if (typeof v[c] === 'string' && v[c].trim()) out[c] = v[c]; return out; };
export const wordsOf = set => ({ hi: said(set, 'hi'), bye: said(set, 'bye'), byes: byesOf(set) });
// Other closing words: the translations of the old ones go in the same step.
export const saveWord = (k, v) => { const s = String(v || '').replace(/\s+/g, ' ').trim().slice(0, WORDS[k]), w = s && !(k === 'bye' && s === BYE) ? s : null; return db.update(SET, k === 'bye' ? { bye: w, byes: null } : { [k]: w }); };
// The closing words as this screen shows them (m: sessions/CODE/meta): the teacher's own in the language shown, else as they typed them, else the
// site's own. short: the phones' shorter default. The greeting is never translated. In a language from right to left the line runs that way although a
// greeting in English letters stands first (dir="auto" would go by its first letter), and the greeting keeps its full stop on its own side.
const laid = (s, c) => (dirOf(c) !== 'rtl' ? s : '\u200F' + s.replace(/^[A-Za-z][A-Za-z .,!'’-]*[A-Za-z.,!]/, x => '\u2066' + x + '\u2069'));
export function closing(m, short) {
  const c = lang(), own = m && m.bye, said = own && m.byes && m.byes[c];
  if (own) return typeof said === 'string' && said ? laid(said, c) : own;
  if (short) return short;
  if (c === 'en') return BYE;
  return laid('Jazakum Allahu khayran. ' + t('See you next week.'), c);
}

// The time that "A daily reminder" suggests to students.
export const REMIND_AT = '18:00';
export const remindOf = set => (set && /^([01]\d|2[0-3]):[0-5]\d$/.test(set.remind || '') ? set.remind : REMIND_AT);
export const saveRemind = t => (t === REMIND_AT || !/^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? db.remove(`${SET}/remind`) : db.set(`${SET}/remind`, t));
export const lessonSet = set => {
  const v = (set && set.lesson) || {}, out = { ...LESSON };
  for (const k of Object.keys(LESSON)) if (typeof v[k] === typeof LESSON[k]) out[k] = v[k];
  return out;
};

// Read when a teacher opens the dashboard or a lesson. Without a connection everything is at its first value.
export async function loadSet() {
  let set = null;
  try { set = await db.get(SET); } catch { /* first values */ }
  const v = lessonSet(set);
  setPace(v.pace); setWorth(v.points);
  return set || {};
}
// The languages by name, for the requests a teacher copies (lesson-help.js). [code, name, own]: own = true for a language with its own
// alphabet (people also write its words in English letters, so the helper is asked for both). The order is the order people see
// everywhere (i18n.js LANGUAGES). Answers in other languages come with "Translate this lesson" (lesson-say.js); the list
// kept before that at classroom/set/langs is not read any more.
export const LANGS = [['ar', 'Arabic', true], ['ur', 'Urdu', true], ['tr', 'Turkish'], ['so', 'Somali'], ['fr', 'French'], ['bn', 'Bengali', true],
  ['fa', 'Persian', true], ['bs', 'Bosnian'], ['sq', 'Albanian'], ['hi', 'Hindi', true], ['ps', 'Pashto', true], ['id', 'Indonesian (Malay)']];
export const ownLetters = k => { for (const l of LANGS) if (l[0] === k) return !!l[2]; return false; };
export const saveSwitch = (k, on) => (on ? db.remove(`${SET}/${k}`) : db.set(`${SET}/${k}`, false));
export const saveLesson = (k, v) => (v === LESSON[k] ? db.remove(`${SET}/lesson/${k}`) : db.set(`${SET}/lesson/${k}`, v));
