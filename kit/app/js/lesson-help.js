// The instructions for a helper (any AI chat, or another teacher) so that its draft pastes straight into
// "Paste a lesson". The whole format is here, with every kind of block: quick.js reads it. When a kind of
// block is added to the site, add it to both.
// Everything here that is copied into an AI chat stays in English (its format is what quick.js reads); only the names a teacher reads
// on screen (sizeName, langList) go through t().
// words: lead
import { THEMES } from './themes.js';
import { LANGS, ownLetters } from './settings.js';
import { t, nameOf as ownName } from './i18n.js';

export const SIZES = [['short', 'Short', 'about 8 blocks, for 20 to 30 minutes'], ['normal', 'Normal', 'about 14 blocks, for 45 to 60 minutes'], ['long', 'Long', 'about 20 blocks, for 75 to 90 minutes']];
// A size's name as the teacher reads it (SIZES keeps the English; its third column goes to the AI chat).
export const sizeName = k => (k === 'short' ? t('Short') : k === 'normal' ? t('Normal') : k === 'long' ? t('Long') : k);

// The languages teams may answer in (settings.js langsOf): their names, "Arabic, Urdu and Turkish".
const nameOf = k => (LANGS.find(x => x[0] === k) || [k, k])[1];
export const langNames = codes => { const n = codes.map(nameOf); return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n.join(''); };
// The same list as the teacher reads it on screen, in the teacher's language (langNames stays English: it goes into the requests).
export const screenName = k => {
  switch (k) {
    case 'ar': return t('Arabic');
    case 'ur': return t('Urdu');
    case 'tr': return t('Turkish');
    case 'so': return t('Somali');
    case 'fr': return t('French');
    case 'bn': return t('Bengali');
    case 'fa': return t('Persian');
    case 'bs': return t('Bosnian');
    case 'sq': return t('Albanian');
    case 'hi': return t('Hindi');
    case 'ps': return t('Pashto');
    case 'id': return t('Indonesian (Malay)');
    default: return nameOf(k);
  }
};
// A screen language as the big screen's language is offered (the start sheet, the remote): "Urdu (اردو)"; English as itself.
export const tvName = c => (c === 'en' ? 'English' : `${screenName(c)} (${ownName(c)})`);
export const langList = codes => { const n = codes.map(screenName); return n.length > 1 ? t('{list} and {last}', { list: n.slice(0, -1).join(', '), last: n[n.length - 1] }) : n.join(''); };
// What the helper should add for every typed answer, in those languages (also used by "Add the other languages", langs-add.js). A
// language with its own alphabet (settings.js LANGS, ownLetters: Arabic, Urdu) is asked for twice, plainly: in its own letters AND in
// English letters, as two answers (PLAN.md decision 16: helpers gave only "sabr" when the old wording was softer).
export function langRule(codes) {
  const one = codes.length === 1, own = codes.filter(ownLetters), rest = codes.length - own.length;
  const s = `add the everyday word in ${one ? langNames(codes) : 'each of these languages'} as more answers that count, after slashes`;
  if (!own.length) return `${s}, written in ${one ? 'its' : "each language's"} own letters`;
  const letters = own.length === 1 ? `${langNames(own)} letters` : "that language's own letters";
  return `${s}${rest ? ", written in each language's own letters" : ''}. ${rest ? `For ${langNames(own)}, give` : 'Give'} every word as two separate answers: written in ${letters}, and also its common spelling in English letters. The spelling in English letters alone is not enough: always give both`;
}
export const langSure = "Only single common words you are sure of; never words taken from an ayah, a hadith or a du'a.";
// The example of both, for a language with its own letters (the same words as earlier).
const EG_OWN = '"ANSWER: patience / sabr / صبر" (in TOP ANSWERS: "- patience (also: sabr, صبر) (40)")';

// o.langs: the languages switched on (settings.js langsOf); missing = Arabic alone, the first value.
export function helperText(o = {}) {
  const size = SIZES.find(s => s[0] === o.size) || SIZES[1], said = v => String(v || '').trim();
  const langs = Array.isArray(o.langs) ? o.langs : ['ar'], own = langs.filter(ownLetters);
  // what the format lines below show for those words: with its own letters, both forms, so that the example cannot be misread
  const words = !langs.length ? [] : langs.length > 1 ? ['the word in each language'].concat(own.length ? [`${langNames(own)} also in English letters`] : [])
    : own.length ? [`the ${langNames(langs)} word in ${langNames(langs)} letters`, 'the same word in English letters'] : [`the ${langNames(langs)} word`];
  const word = words.join(' / '), wordC = words.join(', ');
  const eg = own.length ? EG_OWN : `"ANSWER: patience / ${word}" (in TOP ANSWERS: "- patience (also: ${wordC}) (40)")`;
  const many = langs.length ? `
- Many in the room speak ${langNames(langs)}. For every answer that teams type (FILL IN, CLUE BY CLUE, the short answers on a BOARD and each TOP ANSWERS line), ${langRule(langs)}, for example ${eg}. ${langSure}` : '';
  return `I lead a weekly Islamic study circle (halaqah) for young people. Please write a lesson for me in the exact plain-text format below. I paste your answer straight into my lesson website, which turns it into slides and team games: the questions show on a big screen and the teams answer on their phones.

TOPIC: ${said(o.topic) || '[WRITE YOUR TOPIC HERE]'}
AGE: ${said(o.age) || '12 to 16'}
LENGTH: ${size[2]}${said(o.extra) ? `
ALSO: ${said(o.extra)}` : ''}

RULES ABOUT RELIGION (these come first)
- Never write the Arabic or the translation of an ayah, a hadith or a du'a. Give only the reference, for example "AYAH: Al-Baqarah 2:153" or "HADITH: Sahih Muslim 2999". I paste the words myself from a source I trust.
- Only refer to ayat and hadith that you are certain exist, with their exact reference. Leave out anything weak or disputed. If you are not certain of a fact, leave it out.
- No question may depend on an opinion that scholars differ about.

RULES ABOUT THE TEXT
- Answer with the lesson only, inside one code block. Nothing before it and nothing after it. Plain text: no tables, no bold, no emoji.
- Use only the kinds of block listed below. Each block starts on a new line with its name in capitals and a colon. Leave one empty line between blocks, and none inside a block.
- Mark the right answer with a star at the end of its line. Exactly one right answer for each question, and it must be definitely right.
- Keep it short: a question up to 120 letters, an answer up to 60, a point on a slide up to 12 words and at most 5 points on a slide.${many}

WHAT MAKES A LESSON FUN
- Open with a POLL or a WORD CLOUD, so that everyone has an opinion before the teaching starts.
- Never put more than two teaching blocks in a row. After each idea comes a game about that idea.
- Use at least five different kinds of game. Put the biggest one (BOARD, BUZZER, TOP ANSWERS or CLUE BY CLUE) near the end.
- Give every SLIDE a LISTEN FOR line, whose answer comes up in the next game.
- Wrong answers should be believable, and never silly or disrespectful.
- End with a SHORT ANSWER about one thing to do this week.
- Put what I could say, or a short true story with its source, in NOTES. Only I see the notes.

THE LESSON'S OWN SETTINGS (at the very top; only LESSON is needed)

LESSON: the name of the lesson
THEME: one of ${Object.values(THEMES).map(t => t.name).join(', ')}
PLAY TOGETHER: yes (only when the whole room should build one picture together instead of competing)
LATER QUESTIONS WORTH MORE: yes

BLOCKS FOR TEACHING

TITLE: the opening title, or the title of a new section
SUBTITLE: one line underneath

SLIDE: a heading
- a short point
- another short point
LISTEN FOR: a question for the teams to listen for while I speak
PICTURE: what picture would fit here (places, nature and objects only; no people or animals)
PICTURE PLACE: right
NOTES: what I could say here

AYAH: surah name and number:ayah
LISTEN FOR: what to listen for

HADITH: collection and number

MEMORISE: the reference of a short ayah, hadith or du'a that the room learns by heart

GAMES THE TEAMS PLAY ON THEIR PHONES

POLL: a question with no right answer
- a choice
- another choice

WORD CLOUD: a question that each team answers in one to three words

QUESTION: a multiple choice question with 2 to 6 answers
A) a wrong answer
B) the right answer *
C) a wrong answer
D) a wrong answer

TRUE OR FALSE: a statement
ANSWER: False

FILL IN: a sentence with ___ in place of the missing word
ANSWER: the word / another spelling that also counts${word ? ' / ' + word : ''}

MATCH: an instruction (2 to 6 pairs)
left item = right item
left item = right item
left item = right item

ORDER: an instruction (3 to 6 items, written here in the right order; the site mixes them up)
1. the first item
2. the second item
3. the third item

GUESS: a question whose answer is a number; the nearest team wins
ANSWER: 114
UNIT: surahs

SHORT ANSWER: a question the teams answer in a sentence; I choose which to show

BIG GAMES

CLUE BY CLUE: Who am I? (or: Which place is it? What is it?)
- the hardest clue
- an easier clue
- another clue
- the easiest clue
ANSWER: the answer / another spelling${word ? ' / ' + word : ''}
POINTS: 300

FIND IT: a question about a place on a map or a picture (the teams tap it on their phones; the closest team wins)
PICTURE: which map or picture I should add (I add it myself and mark the right place; no people or animals)

TOP ANSWERS: a question with 4 to 8 right answers, the most likely one first
- an answer (40)
- another answer (30)
- another answer (also: other words for it${wordC ? ', ' + wordC : ''}) (20)
- another answer (10)
GUESSES: 3
TAKE TURNS: no (yes = the teams say their guesses out loud in turns, without phones)

BUZZER: the name of the round (I read the questions aloud; the first team to buzz answers)
- a question? = its answer
- a question? = its answer (200 points)

BOARD: the name of the board (2 to 6 categories with 3 to 5 questions each, the easiest first)

CATEGORY: a category name
QUESTION: an easy question
ANSWER: its short answer
QUESTION: a harder question
A) a wrong answer
B) the right answer *
C) a wrong answer
TRUE OR FALSE: a hard statement
ANSWER: True

CATEGORY: another category name
QUESTION: an easy question
ANSWER: its short answer

LINES THAT MAY STAND UNDER ANY GAME (leave them out to use the usual values)

POINTS: 100
TALK TIME: 15 (seconds to talk it over before answers open)
ANSWER TIME: 30 (seconds to answer; 0 means no limit)
NOTES: what I could say after the answer

Before you answer, check your lesson: every game has its right answer marked, every reference is real, and nothing stands outside the blocks.
`;
}

// What to send back when some blocks need fixing: a list the helper can work from.
export const fixText = list => `Some blocks of the lesson could not be used as they are. Please fix only these, keep the same format, and send the whole lesson again in one code block:
${list.map(x => `- Block ${x.n}, ${x.kind}${x.what ? ` "${x.what}"` : ''}: ${x.why}`).join('\n')}
`;
