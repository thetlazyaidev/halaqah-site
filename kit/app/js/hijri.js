// The Islamic date for the students' prayer times and Today sheets, and the teacher's card (HANDOFF.md 9.2 D).
// The day, month and year come from the browser's own calendar (Intl, 'islamic-umalqura'); the month names
// are our own, in English letters. The Islamic day begins at Maghrib: with the class's place set, from
// prayer.js; without it, at midnight. The teacher may move the date one or two days earlier or later for
// the moon sighting: classroom/garden/hijri, a whole number from -2 to 2 (missing = 0). A browser without
// that calendar gets null, and then nothing is shown. The notes a student sees in a sacred month are
// built in below (SACRED_NOTES), in wording the teacher approved: they name their sources
// and quote no verse or hadith. Do not change them without the teacher.
//   hijriDate(now, cg)  -> { day, month, year, name, text: '5 Rajab 1448' } | null
//   hijriShift(cg)      -> -2 .. 2
//   sacredNote(h)       -> { key, words, why, mark: 'YEAR-MONTH' } for the four sacred months, else null
//   SACRED              -> { 1: 'm1', 7: 'm7', 11: 'm11', 12: 'm12' }: the four sacred months and the key of their note
import { placeOf, cleanPray, prayerTimes } from './prayer.js';

export const MONTHS = ['Muharram', 'Safar', 'Rabi\' al-Awwal', 'Rabi\' al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Sha\'ban', 'Ramadan', 'Shawwal', 'Dhul-Qa\'dah', 'Dhul-Hijjah'];
export const SACRED = { 1: 'm1', 7: 'm7', 11: 'm11', 12: 'm12' };
export const SHIFT_MAX = 2;

// Approved by the teacher. Character for character: do not edit.
export const SACRED_NOTES = {
  why: "Allah\u00A0ﷻ tells us in the Qur'an (Surah at-Tawbah, 9:36) that the year has twelve months and that four of them are sacred, and He tells us not to wrong ourselves in them. The Prophet, peace and blessings be upon him, named them: Dhul-Qa'dah, Dhul-Hijjah, Muharram and Rajab (al-Bukhari and Muslim). Even before Islam the Arabs held these months sacred: fighting and bloodshed were forbidden in them, so that people could travel safely to Makkah for pilgrimage. Because Allah\u00A0ﷻ tells us not to wrong ourselves in them, good deeds are multiplied in these months and sins are more serious. So take extra care: guard your prayers, your tongue and your temper, and do more good.",
  m1: "Muharram is the first month of the Islamic year. The Prophet, peace and blessings be upon him, called it the month of Allah\u00A0ﷻ and said that the best fasting after Ramadan is in it (Muslim). Its tenth day is Ashura, the day Allah\u00A0ﷻ saved Musa, peace be upon him, and his people. The Prophet fasted that day and encouraged Muslims to fast it (al-Bukhari and Muslim), and he intended to fast the ninth with it (Muslim).",
  m7: "Rajab is the seventh month. It stands on its own, between Jumada al-Akhirah and Sha'ban, while the other three sacred months come one after another. No special prayer or fast is assigned to Rajab. It is still a sacred month, so good deeds are multiplied in it and sins are more serious. Ramadan is two months away, so Rajab is a good time to start getting ready. Scholars of the past used to say that Rajab is the month for planting, Sha'ban for watering and Ramadan for the harvest.",
  m11: "Dhul-Qa'dah is the eleventh month and the first of three sacred months in a row. Its name comes from sitting: in old times people stopped fighting and stayed home in it. It is the month of getting ready for Hajj: pilgrims set out for Makkah, and the Hajj itself is performed in Dhul-Hijjah. The Prophet, peace and blessings be upon him, made 'umrah in Dhul-Qa'dah (al-Bukhari and Muslim).",
  m12: "Dhul-Hijjah is the last month of the year and the month of Hajj. Its first ten days are the best days of the year for good deeds (al-Bukhari). This is about the daytime: these ten days are better even than the days of Ramadan, while the nights of Ramadan, above all its last ten, are still the best nights. The ninth is the Day of 'Arafah. Fasting it, for those not on Hajj, wipes away the minor sins of the year before and the year after (Muslim); major sins need sincere repentance. It is also the best day of the year for making du'a (at-Tirmidhi). The tenth is Eid al-Adha. Fill these days with takbir, prayer, charity and kindness."
};

// Shown when the golden stars of Ramadan's last ten nights are tapped (garden/feast.js). Approved by the teacher.
// Character for character: do not edit.
export const LAST_TEN_NOTE = "These are the last ten nights of Ramadan, the best nights of the year. Laylat al-Qadr is among them, and Allah\u00A0ﷻ tells us it is better than a thousand months (Surah al-Qadr, 97:3). The Prophet, peace and blessings be upon him, told us to look for it in the odd nights of the last ten (al-Bukhari).";

let fmt = null, tried = false;
function calendar() {
  if (tried) return fmt;
  tried = true;
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
    if (f.resolvedOptions().calendar === 'islamic-umalqura' && typeof f.formatToParts === 'function') fmt = f;
  } catch (e) { fmt = null; }
  return fmt;
}

export function hijriShift(cg) {
  const n = Math.round(+(cg && cg.hijri));
  return Number.isFinite(n) ? Math.max(-SHIFT_MAX, Math.min(SHIFT_MAX, n)) : 0;
}

// The Islamic date of a calendar day (a Date at its noon), or null.
function ofDay(d) {
  const f = calendar();
  if (!f) return null;
  try {
    const parts = f.formatToParts(d), get = t => { const p = parts.find(x => x.type === t); return p ? parseInt(p.value, 10) : NaN; };
    const day = get('day'), month = get('month'), year = get('year');
    if (!(month >= 1 && month <= 12 && day >= 1 && day <= 30 && year > 0)) return null;
    return { day, month, year, name: MONTHS[month - 1], text: `${day} ${MONTHS[month - 1]} ${year}` };
  } catch (e) { return null; }
}

export function hijriDate(now = new Date(), cg = null) {
  let after = false;
  const place = placeOf(cg);
  if (place) {
    try {
      const t = prayerTimes(now, place.lat, place.lon, cleanPray(cg && cg.pray));
      after = !!(t.maghrib && now.getTime() >= t.maghrib.getTime());
    } catch (e) { after = false; }
  }
  return ofDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + (after ? 1 : 0) + hijriShift(cg), 12));
}

// The built-in note for the sacred month of `h` (and the note on why the four are sacred), or null when it
// is not one of the four. `mark` is what the student's page remembers once the note has been opened.
export function sacredNote(h) {
  const key = h && SACRED[h.month];
  return key ? { key, words: SACRED_NOTES[key], why: SACRED_NOTES.why, mark: `${h.year}-${h.month}` } : null;
}

// The great days the garden marks on its lawn (garden/feast.js): { kind: 'ramadan' | 'hajj', day } or null. The Islamic day begins at
// Maghrib when the class's place is set, and moves with the teacher's moon setting; with the season look switched off nothing shows.
export function feastNow(cg, now = new Date()) {
  if (cg && cg.season === 'off') return null;
  const h = hijriDate(now, cg); if (!h) return null;
  return h.month === 9 ? { kind: 'ramadan', day: h.day } : h.month === 12 && h.day <= 10 ? { kind: 'hajj', day: h.day } : null;
}
// The season look of today (season.js), by the same Islamic date: from Maghrib when the place is set.
export function seasonFor(cg, now = new Date()) {
  const set = cg && cg.season;
  if (set === 'ramadan' || set === 'eid') return set;
  const h = set === 'off' ? null : hijriDate(now, cg); if (!h) return '';
  return h.month === 9 ? 'ramadan' : (h.month === 10 && h.day <= 3) || (h.month === 12 && h.day >= 10 && h.day <= 13) ? 'eid' : '';
}
