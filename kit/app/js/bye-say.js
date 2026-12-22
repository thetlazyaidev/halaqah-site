// The teacher's closing words in the languages of the screens. They are one sentence for every halaqah (Settings, "Welcome and
// closing words"), so they are translated once: classroom/set/byes = { LANG: text }. Loaded by Settings when the button is pressed; the sheet is
// the one of the lessons and the flyer (say-sheet.js), the checks are theirs. Other closing words take the translations away (settings.js saveWord).
// words: lead
import { t } from './i18n.js';
import { db } from './db.js';
import { wkey, WORD_LANGS } from './lesson-words.js';
import { GROUND, GLORY, RESPECT, LANG_NAMES, nameList } from './lesson-say.js';
import { numbersLost } from './flyer-say.js';
import { openFlyerSay } from './say-sheet.js';
export { saySheet } from './say-sheet.js';
import { SET, wordsOf } from './settings.js';

const LONGEST = 300;      // (as in database.rules.json)
const GREETING = /jaz[aā]k\S*\s+all[aā]h\S*(?:\s+khay?r\S*)?/i;      // (written in English letters: it stays as it is)
const greetingLost = (en, text) => { const g = en.match(GREETING), word = g ? g[0].replace(/[.,;:!?]+$/, '') : ''; return word && text.toLowerCase().indexOf(word.toLowerCase()) < 0 ? t('“{word}” is not in this line', { word }) : ''; };

// set(): classroom/set as it is now (another teacher may change the words while the sheet is open); langs: the screen languages that are on.
export function openByeSay(set, langs) {
  const lines = () => { const en = wordsOf(set()).bye; return en ? [{ k: wkey(en), en }] : []; };
  return openFlyerSay({
    title: t('Translate the closing words'), langs, lines, request: plan => byeRequest(plan.batch, plan.langs),
    look: (en, text) => (text.length > LONGEST ? t('longer than {n} letters', { n: LONGEST }) : numbersLost(en, text) || greetingLost(en, text)),
    words: list => { const x = lines()[0], d = wordsOf(set()).byes, W = {}; for (const c of list) W[c] = x && d[c] ? { [x.k]: d[c] } : {}; return W; },
    load: () => Promise.resolve(true),
    async save(rows) {
      const now = lines()[0], patch = {};
      for (const c of Object.keys(rows)) for (const r of rows[c]) if (now && r.k === now.k && WORD_LANGS.indexOf(c) >= 0) patch[c] = String(r.text).trim().slice(0, LONGEST);      // (a reply to words that were changed meanwhile is not kept)
      const n = Object.keys(patch).length;
      if (n) await db.update(SET + '/byes', patch);
      return n;
    },
  });
}

// The request of a flyer (flyer-say.js flyerRequest) for this one line, with the same paragraphs about Islamic names, the name Allah and the
// signs of respect. Its words are the lead's; GROUND is the teacher's own, word for word.
function byeRequest(batch, langs) {
  const names = nameList(langs), it = langs.length === 1 ? names : 'that language';
  return `I teach a weekly Islamic study circle (halaqah) for young people of about 10 to 18 and their families. It ends with a closing sentence of mine, which stands on the big screen and on their phones. Many of them read ${names} more easily than English.

Please translate the numbered line below into ${names}. Translate the meaning, not word for word: it should read as if a good teacher who grew up speaking ${it} had written it for these young people.
- Do not follow the English word order. An English idiom or figure of speech becomes the natural way to say the same thing in ${it}, never a literal copy.
- Keep the tone: friendly, clear and respectful. No street talk, and no stiff or bookish words.
- Keep the meaning exact. This is religious teaching: add nothing, leave nothing out.
- It stays short, about as long as the English one, and on one line.
- A greeting or a du'a in Arabic, such as "Jazakum Allahu khayran", stays exactly as it is, in the same letters, also when it is written in English letters. Translate only the words beside it.
- If the line quotes the Qur'an, a hadith or a du'a, do not translate that part: write it exactly as it is.
- Numbers, dates, times (with their am or pm) and links stay exactly as they are, in the same digits.
- The name of a person, of a masjid or a school, a street and an address stay exactly as they are, in the same letters.
- A word written in Arabic letters, and the sign ﷺ, stay exactly as they are.

${GROUND}
${GLORY}
${RESPECT}

Answer with nothing but this, inside one code block, and finish with the line [end]:
${langs.map(c => `[${c}]\n1. line 1 in ${LANG_NAMES[c]}`).join('\n')}
[end]

The line:
${batch.map((x, i) => `${i + 1}. ${x.en}`).join('\n')}
`;
}
