// A day in the page's language. Phones write most languages well by themselves (Intl); three of the site's languages they do not:
// Bosnian comes out as "M12 26" and Somali and Pashto in English (Edge and Chrome). Those three are written from the lists here;
// the flyer (flyer-dates.js) uses the same lists. day: { weekday, day, month, year } as for Intl ('short' or 'long', 'numeric').
import { lang } from './i18n.js';
const L = s => s.split(' ');
export const OWN = {
  so: { days: L('Axad Isniin Talaado Arbaco Khamiis Jimco Sabti'), months: L('Janaayo Febraayo Maarso Abriil May Juun Luuliyo Agoosto Sebtembar Oktoobar Nofembar Diseembar'),
    short: L('Axd Isn Tal Arb Kha Jim Sab'), mshort: L('Jan Feb Mar Abr May Jun Lul Ago Seb Okt Nof Dis') },
  bs: { days: L('Nedjelja Ponedjeljak Utorak Srijeda Četvrtak Petak Subota'), months: L('januar februar mart april maj juni juli august septembar oktobar novembar decembar'),
    short: L('Ned Pon Uto Sri Čet Pet Sub'), mshort: L('Jan Feb Mar Apr Maj Jun Jul Aug Sep Okt Nov Dec') },
  ps: { days: L('یکشنبه دوشنبه سه‌شنبه چهارشنبه پنجشنبه جمعه شنبه'), months: L('جنوري فبروري مارچ اپریل مۍ جون جولای اګست سپتمبر اکتوبر نومبر ډسمبر') },
};
const ways = new Map();      // a way of writing days is made once and used again: making it anew for every card is slow
export function dayIn(at, o, c = lang()) {
  const d = new Date(at), w = OWN[c];
  if (!w) {
    const k = c + JSON.stringify(o); if (!ways.has(k)) ways.set(k, new Intl.DateTimeFormat(c === 'en' ? undefined : c, o));
    return ways.get(k).format(d);
  }
  const wd = o.weekday && (o.weekday === 'short' && w.short ? w.short : w.days)[d.getDay()];
  let m = o.month && (o.month === 'short' && w.mshort ? w.mshort : w.months)[d.getMonth()];
  if (m && c === 'bs') m = m.toLowerCase();      // (months are small inside a line; the list has them large for the flyer's round places)
  const rest = [o.day ? d.getDate() + (c === 'bs' ? '.' : '') : '', m, o.year ? d.getFullYear() + (c === 'bs' ? '.' : '') : ''].filter(x => x).join(' ');
  return [wd, rest].filter(x => x).join(c === 'ps' ? '، ' : ', ');
}
