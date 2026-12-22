// The garden's Ramadan and Eid look: which one shows now.
// The teacher's setting is classroom/garden/season: 'ramadan' or 'eid' (shown by hand), 'off' (never),
// or missing (automatic: it follows the Islamic calendar the browser knows, Umm al-Qura).
// Automatic: the month of Ramadan; Eid al-Fitr 1 to 3 Shawwal; Eid al-Adha 10 to 13 Dhul Hijjah.
// The moon may be sighted a day earlier or later than the calendar says, so the teacher can switch it
// by hand. A browser without that calendar shows neither (''), and nothing breaks.
//
//   seasonNow(setting, date, shift) -> 'ramadan' | 'eid' | ''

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

// The Islamic month (1 to 12) and day of a date, or null.
export function hijri(date = new Date()) {
  const f = calendar();
  if (!f) return null;
  try {
    const parts = f.formatToParts(date), get = t => { const p = parts.find(x => x.type === t); return p ? parseInt(p.value, 10) : NaN; };
    const month = get('month'), day = get('day');
    return month >= 1 && month <= 12 && day >= 1 && day <= 30 ? { month, day } : null;
  } catch (e) { return null; }
}

// shift: the teacher's moon-sighting setting (classroom/garden/hijri, -2 to 2 days; hijri.js), so that the
// automatic look moves with the Islamic date the students see.
export function seasonNow(setting, date = new Date(), shift = 0) {
  if (setting === 'ramadan' || setting === 'eid') return setting;
  if (setting === 'off') return '';
  const n = Math.round(+shift), by = Number.isFinite(n) ? Math.max(-2, Math.min(2, n)) : 0;
  const h = hijri(by ? new Date(date.getFullYear(), date.getMonth(), date.getDate() + by, date.getHours(), date.getMinutes()) : date);
  if (!h) return '';
  if (h.month === 9) return 'ramadan';
  if ((h.month === 10 && h.day <= 3) || (h.month === 12 && h.day >= 10 && h.day <= 13)) return 'eid';
  return '';
}

// The words for the teacher's card.
export const SEASON_NAME = { ramadan: 'the Ramadan look', eid: 'the Eid look', '': 'the usual garden' };
