// The signs ﷻ after the name Allah and ﷺ after the Prophet Muhammad in a translated line. SIGNED below is a table, one row for each of the two.
// The companions, the prophets and the angels have no row: "Ali" and "Musa" are other people too, and only the AI, which reads the sentence, gives
// them their signs. The request asks the AI for all of them (GLORY and RESPECT in lesson-say.js); this file puts these two in where a line of a
// reply came without them. Loaded only by "Translate this lesson" (say-sheet.js): never by a phone, the big screen or the remote.
// WHEN IN DOUBT NOTHING IS ADDED: a missing sign is better than a sign in a strange place. The sign goes after the FIRST word that is the name
// by itself (with its endings), once in a line, and never:
//   in a line that glorifies Allah already, or that stands as in the English (a quote may be left so), or whose English has الله in Arabic
//   where the English names Allah only inside a fixed phrase, a wish of respect after a name, or a person's name
//   inside a fixed phrase ("Allahu akbar", "in sha Allah", رسول الله), a wish of respect, or double quotes (the site cannot know what is quoted)
import { lettersOf } from './blocks.js';
import { NAMES, ENDS_RE, isWordOf } from './say-names.js';
import { LINE_MAX } from './lesson-words.js';

const listOf = s => new Set(s.split(/\s+/).filter(Boolean).map(lettersOf));
const anyOf = list => new RegExp(' (?:' + list.map(lettersOf).join('|') + ') ');

// ---------- words that glorify Allah ----------

// ﷻ and its two younger sisters (U+FDFE, U+FDFF), or the usual words, in Latin letters (on folded text: "Teâlâ" is "teala", "(c.c.)" is "c c") ...
const SIGNS = /[\uFDFB\uFDFE\uFDFF]/;
const LATIN = / s(?:ou|u|o)[bp][hx]?[ae]+n[ae]+h[oue]| t[ae]c?[ae]+l[ae]+ | c?[ae]zz[ae] ?(?:wa|we|ve|va|u|ou) ?(?:j|dj|dz|c|xh)[ae]l| (?:j|dj|dz|c|xh)[ae]ll[ae]? (?:(?:j|dj|dz|c|xh)[ae]l[ae]+l|sh?[ae]n)| (?:swt|s w t|c c|cc|dz s|xh sh|xhsh|azwj) /;
// ... in Arabic letters, Bengali and Hindi.
const WORDS = anyOf(['سبحانه', 'سبحانہ', 'تعالى', 'وتعالى', 'تعالیٰ', 'جل جلاله', 'جل وعلا', 'جل و علا', 'جل شأنه', 'عز وجل', 'عز و جل', 'عزوجل',
  'তাআলা', 'তা\'আলা', 'তায়ালা', 'সুবহানাহু', 'জাল্লা জালালুহু', 'तआला', 'ताला', 'सुब्हानहु', 'सुबहानहु', 'सुब्हानहू', 'जल्ल जलालुहू']);
// Words for "exalted", "glorified": everyday words too, so they are looked at only where the English line glorifies Allah.
const LOOSE = new RegExp(' (?:yuce|uzvis|svevis|slavljen|i? ?larte|i? ?lavder|i? ?madh|exalt|tres haut|gloire|glorif|maha|kor ahaa|sarree|' + ['متعال', 'بلند', 'پاک', 'لوی', 'মহান', 'পবিত্র', 'महान', 'पाक', 'बुलंद', 'पवित्र'].map(lettersOf).join('|') + ')');

// ---------- fixed phrases ----------

// The word before the name, and the word after it, that make a fixed phrase of the two. (One-word forms such as inşallah are not the name at all.)
const BEFORE = listOf(`shaa sha cha sya syaa insha inshaa incha insa insya insyaa masha mashaa masa macha masya illa bismi subhan subhana subhaan soubhan soubhana subxaan subxaana
  hamdu xamdu rasul rasulu rasool resul resulu abd abdu abdi radi radiya radhi radhiya rahima rahimahu salla jazak jazaka jazakum dzezak dzezake barak baraka baarak
  astaghfiru astagfiru estagfiru hasbi hasbuna wa ya
  شاء شا ماشاء ماشا إنشاء انشا بسم الحمد حمد سبحان إلا رسول لرسول برسول نبي عبد لعبد رضي رضى صلى صلّ رحمه رحمها رحمهم رحمهما حفظه حفظها حفظهم جزاك جزاكم بارك أستغفر أعوذ نعوذ حسبي حسبنا يا
  শা ইনশা মাশা সুবহান রাসূল রাসুল রসূল রসুল আবদ ইল্লা বিসমি शा इंशा इन्शा माशा सुब्हान सुबहान रसूल अब्द इल्ला बिस्मि`);
const TWO = ['in sa', 'ma sa'];      // (in şa Allah; "sa" alone is Bosnian "with")
const AFTER = listOf(`akbar akber ekber akbaru ekberu alam alem aclam hafiz hafez haafiz khayran hayran
  أكبر اکبر أعلم حافظ پاک میاں আকবার আকবর হাফেজ হাফিজ পাক अकबर हाफ़िज़ पाक मियाँ मियां`);

// A wish of respect after somebody's name, in the English line ...
const RESPECT = / may allah (?:be (?:well )?pleased|have mercy|bless (?:him|her|them)|send|preserve (?:him|her|them))| allah be (?:well )?pleased| (?:of allah|peace|mercy|blessings?|prayers) be (?:up)?on /g;
const SHORT = /\(\s*(?:pbuh|s\.?\s?a\.?\s?w\.?\s?s?\.?|r\.?\s?a\.?|r\.?\s?h\.?|a\.?\s?s\.?)\s*\)|\bpbuh\b/i;      // (on the raw line: peace be upon him, and the others, in letters)
// ... and the words such a wish is made of in the twelve languages: with one of them in the same clause, the name stands in the wish.
const WISH = new RegExp('^(?:razi|rahmet|selam|salat|salam|bereket|l?agree|satisfait|misericorde|paix|salut|priere|benedic|zadovolj|smil|milost|mir$|spas|blagoslov|kenaq|meshir|paqj|paqe|bekim|raali|naxar|nabad|korkiisa|ridh|ridla|meridh|rahmat|merahmat|shalawat|selawat|sejahtera|kedamaian|berkah|keberkahan|pleased|mercy|peace|bless|' +
  ['رضي', 'راضي', 'رحم', 'رحمت', 'سلام', 'صلى', 'صلوات', 'درود', 'خشنود', 'خوښ', 'সন্তুষ্ট', 'রহম', 'শান্তি', 'সালাম', 'দরুদ', 'राज़ी', 'रहम', 'सलाम', 'शांति'].map(lettersOf).join('|') + ')');

// ---------- the Prophet Muhammad ----------

// the name Muhammad, "when referring to the Prophet peace be upon him, should always have" ﷺ. The site can know that it is
// he only where the English calls him Prophet or Messenger beside the name (folded line); "Muhammad read about the Prophet Ibrahim" is no such line.
const at = NAMES.findIndex(x => x.en[0] === 'Muhammad'), MUHAMMAD = NAMES[at], any = list => '(?:' + list.map(f => lettersOf(f.replace('^', ''))).join('|') + ')';
const HIM = any(MUHAMMAD.en), OTHER = any([].concat(...NAMES.slice(0, at).map(x => x.en)));      // (the list begins with the prophets)
const PROPHET = new RegExp(' (?:prophets?|messengers?)(?: of allah| of god)?(?: name (?:is|was))? ' + HIM + ' | ' + HIM + ' (?:(?:is|was|the|a|an|our|his|allahs|last|final|beloved|chosen|sent|as|to|be) ){0,7}(?:prophet|messenger) (?!' + OTHER + ' )');
const FAITH = / no (?:god|deity) | la ilaha /;      // (the testimony of faith is a fixed phrase)
// Words of respect in the English line or the translated one: the AI wrote the sign or translated them, and the site keeps out of it.
const SALAWAT = / sh?al+[ae]l+[ae]+h| sh?al+a (?:al)?l+[ae]+h| c?[ae]l[aeijy]+h[aeiy]s?s? ?s? ?s[ae]l| (?:pbuh|sav|savs|s a v|s a v s|s a w|s a w s|saws|scw|s c w|csw) /;
const SALAWAT_AR = anyOf(['صلى الله عليه', 'عليه السلام', 'عليه الصلاة', 'عليه وسلم', 'صلعم', 'ص', 'সাল্লাল্লাহু', 'আলাইহিস', 'সা', 'सल्लल्लाहु', 'अलैहि', 'अलैहिस्सलाम', 'स अ व']);
const blessed = (raw, line) => /[\uFDFA\u0610]/.test(raw) || SHORT.test(raw) || /\ba\.\s?s\.|\bSAW\b/.test(raw) || SALAWAT.test(line) || SALAWAT_AR.test(line);

// ---------- the words of a line ----------

const APOS = '\'\u2018\u2019\u02BC\u0060\u00B4', WORD = new RegExp('[\\p{L}\\p{M}\\p{N}]+(?:[\u200C\u200D' + APOS + '-]+[\\p{L}\\p{M}\\p{N}]+)*', 'gu'), CUT = new RegExp('[' + APOS + '-]+');
const ELIDED = /^(?:[dlcsnjmt]|qu|jusqu|lorsqu|puisqu|quoiqu)$/;      // (French: d'Allah, qu'Allah)
const ALLAH_AR = /^(?:[\u0648\u0641]?\u0628|\u0641|\u0643)?\u0627\u0644\u0644\u0647$|^[\u0648\u0641]?\u0644\u0644\u0647$/;      // الله بالله لله (not والله: an oath)
const INDIC = { bn: lettersOf('আল্লাহ'), hi: lettersOf('अल्लाह') };
// Is this word the name Allah by itself, with an ending of its language or none?
function isAllah(word, c) {
  if (/[\u0600-\u06FF\uFDF2]/.test(word)) return ALLAH_AR.test(lettersOf(word));
  const ends = s => !s || (c === 'sq' && s === 'u') || !!(ENDS_RE[c] && ENDS_RE[c][1].test(s));
  if (INDIC[c]) { const f = lettersOf(word); if (f.indexOf(INDIC[c]) === 0) return ends(f.slice(INDIC[c].length).replace(/^\u09CD/, '')); }
  const bits = word.replace(/^all-llah/i, 'Allah').split(CUT).map(lettersOf);
  if (bits.length > 1 && ELIDED.test(bits[0])) bits.shift();
  const m = bits[0].match(c === 'so' ? /^(?:allaah|allah|alle)(.*)$/ : /^(?:allaah|allah)(.*)$/);
  return !!m && ends(m[1]) && (bits.length === 1 || (bits.length === 2 && bits[1].length < 9 && (ends(bits[1]) || word.indexOf('-') < 0)));
}

// ---------- the table ----------

// One row for each name that carries a sign:
//   sign           the sign
//   here           a quick look at a raw line: may the name be in it at all?
//   name(word, c)  is this word of the line the name by itself?
//   done(raw, line)   the line pays this respect already (line: its folded words between spaces)
//   loose          words that count as this respect only where the English line pays it
//   before, two, after   the word before, the two words before and the word after the name that make a fixed phrase of it
//   respectAfter   a sign, a short bracket or words of peace just after the name are the respect in other words: nothing is added
//   when(en, eng)  (if given) only for such an English line, raw and folded
//   inEnglish      (if given) the folded English line holds the name, also inside a phrase or another name
//   quoted         (if given) the folded English line quotes it in Arabic letters: nothing is added
const SIGNED = [
  { sign: '\uFDFB', here: /all|\u0644[\u064B-\u0652\u0670]*\u0644|\uFDF2|\u09B2\u09CD\u09B2|\u0932\u094D\u0932/i, name: isAllah,
    done: (raw, line) => SIGNS.test(raw) || LATIN.test(line) || WORDS.test(line), loose: LOOSE, before: BEFORE, two: TWO, after: AFTER,
    inEnglish: /llah/, quoted: /\u0627\u0644\u0644\u0647/ },
  { sign: '\uFDFA', here: /m|\u0645|\u09AE|\u092E/i, name: (word, c) => isWordOf(MUHAMMAD, word, c), done: blessed, before: new Set(), two: [],
    after: listOf('mustafa bin ibn ben b مصطفى مصطفیٰ بن ابن মুস্তফা मुस्तफ़ा'), respectAfter: true,
    when: (en, eng) => PROPHET.test(eng) && !FAITH.test(eng) && !blessed(en, eng) && !eng.match(RESPECT) },
];

// ---------- putting it in ----------

// The places of a row's name in a line that stand in no fixed phrase: where each such word ends. wish: a wish of respect is about.
function places(row, raw, c, wish) {
  const words = [], quoted = [], out = [];
  let m, clause = 0, last = 0;
  WORD.lastIndex = 0;
  while ((m = WORD.exec(raw))) {
    if (/[^\s]/.test(raw.slice(last, m.index).replace(/[*_]/g, ''))) clause++;      // (a comma, a bracket, a full stop: another clause)
    words.push({ at: m.index, end: last = m.index + m[0].length, raw: m[0], f: lettersOf(m[0]), clause });
  }
  const q = /["\u201C\u201E\u00AB][^"\u201C\u201D\u201E\u00AB\u00BB]*["\u201C\u201D\u00BB]/g;
  while ((m = q.exec(raw))) quoted.push([m.index, m.index + m[0].length]);
  words.forEach((w, i) => {
    if (!row.name(w.raw, c) || quoted.some(r => w.at >= r[0] && w.end <= r[1])) return;
    const same = k => { const x = words[i + k]; return x && x.clause === w.clause ? x : { f: '', raw: '' }; }, was = same(-1), next = same(1);
    const joined = /^[\u0648\u0641]/.test(was.f) ? was.f.slice(1) : '';      // (و and ف are written onto the next word)
    // رحمة الله is "the mercy of Allah"; only رحمه الله, and رحمة الله عليه, are the wish.
    const mercy = /[\u0629\u06C3]$/.test(was.raw) ? /^\u0639\u0644\u064A/.test(next.f) : row.before.has(was.f) || row.before.has(joined);
    if (mercy || row.two.indexOf(same(-2).f + ' ' + was.f) >= 0 || row.after.has(next.f)) return;
    if (wish && words.some(x => x.clause === w.clause && WISH.test(x.f))) return;
    if (row.respectAfter && (/^\s*(?:[(\uFF08][^()]{1,14}[)\uFF09]|[\uFD40-\uFD4F])/.test(raw.slice(w.end)) || words.slice(i + 1, i + 9).some(x => WISH.test(x.f)))) return;
    out.push(w.end);
  });
  return out;
}

function signOne(row, en, text, c) {
  if (!row.here.test(text) || text.length + 2 > LINE_MAX) return text;
  const line = ' ' + lettersOf(text) + ' ', eng = ' ' + lettersOf(en) + ' ';
  if (row.when && !row.when(en, eng)) return text;
  if (row.done(text, line) || (row.loose && row.done(en, eng) && row.loose.test(line)) || (row.quoted && row.quoted.test(eng))) return text;
  const rest = eng.replace(RESPECT, ' | '), wish = rest !== eng || SHORT.test(en);
  if (row.inEnglish && row.inEnglish.test(eng) && !places(row, rest, 'en').length) return text;
  const at = places(row, text, c, wish)[0];
  return at === undefined ? text : text.slice(0, at) + ' ' + row.sign + text.slice(at);
}
// The translated line with the sign after each name of the table that lacks it, or the line as it is. (the English line, the translated
// line, its language)
// Kept for a while: the sheet looks a whole reply over again at every draw.
let seen = new Map();
export function withSigns(en, text, c) {
  if (text === en && /\s/.test(en.trim())) return text;      // (one word alone, a choice "Allah", is no quote: many languages write it as English does)
  const key = c + '\n' + en + '\n' + text;
  let s = seen.get(key);
  if (s === undefined) { if (seen.size > 4000) seen = new Map(); s = SIGNED.reduce((was, row) => signOne(row, en, was, c), text); seen.set(key, s); }
  return s;
}
