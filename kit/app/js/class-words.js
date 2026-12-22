// words: class
// The student page's own helpers for other languages (i18n.js explains the system). The names of the garden's things live in
// their data files in English (garden-art.js, garden/model.js, garden/looks.js ...), where the drawing code and the saved gardens
// use them; the page shows them through nm(), which looks the English up here. In English nm() gives the English back at once.
// The garden's canvas and its films keep their English words: this table is only for what the page writes (menus, sheets, cards).
import { t, tn, lang } from './i18n.js';
import { dayIn } from './dates.js';
import { LOOKS } from './garden/looks.js';

// The page's language for dates and numbers: in English what the phone gives (as before), else the page's own language.
export const loc = () => (lang() === 'en' ? undefined : lang());
export const num = n => (+n || 0).toLocaleString(lang() === 'en' ? 'en-US' : lang());
// A name inside a sentence: its first letter small (in the page's own language).
export const low = s => { s = String(s || ''); const c = lang(); return (c === 'en' ? s.charAt(0).toLowerCase() : s.charAt(0).toLocaleLowerCase(c)) + s.slice(1); };

const NAMES = () => ({
  // trees (garden-art.js TREES, SEED_TREES)
  'Date palm': t('Date palm'), 'Olive tree': t('Olive tree'), 'Fig tree': t('Fig tree'), 'Pomegranate': t('Pomegranate'), 'Cypress': t('Cypress'),
  'Orange tree': t('Orange tree'), 'Grape vine': t('Grape vine'), 'Almond blossom': t('Almond blossom'), 'Lemon tree': t('Lemon tree'),
  'Cherry blossom': t('Cherry blossom'), 'Jacaranda': t('Jacaranda'), 'Red maple': t('Red maple'), 'Golden mimosa': t('Golden mimosa'), 'Magnolia': t('Magnolia'),
  'Flame tree': t('Flame tree'), 'Golden ginkgo': t('Golden ginkgo'), 'Pink redbud': t('Pink redbud'), 'Purple plum': t('Purple plum'), 'Golden trumpet tree': t('Golden trumpet tree'),
  // the lands (garden-art.js MILESTONES, garden/model.js LANDS)
  'The courtyard': t('The courtyard'), 'The stream': t('The stream'), 'The path lights': t('The path lights'), 'The star courtyard': t('The star courtyard'),
  'The arched wall': t('The arched wall'), 'The rose arch': t('The rose arch'), 'The upper terrace': t('The upper terrace'), 'The great fountain': t('The great fountain'),
  'The sky of lanterns': t('The sky of lanterns'), 'The far orchard': t('The far orchard'),
  // the palace, first chapter (garden-art.js HOUSE)
  'The paved court': t('The paved court'), 'The marble terrace': t('The marble terrace'), 'The great arch': t('The great arch'), 'The carved doors': t('The carved doors'),
  'The honeycomb vault': t('The honeycomb vault'), 'The side halls': t('The side halls'), 'The frame of tiles': t('The frame of tiles'),
  'The round tower of windows': t('The round tower of windows'), 'The great dome': t('The great dome'), 'The spire': t('The spire'), 'The grand steps': t('The grand steps'),
  'The mirror pools': t('The mirror pools'),
  // the palace, second chapter (garden/model.js SECOND)
  'The upper halls': t('The upper halls'), 'The carved screens': t('The carved screens'), 'The coloured glass': t('The coloured glass'), 'The left tower': t('The left tower'),
  'The right tower': t('The right tower'), 'The wooden bay windows': t('The wooden bay windows'), 'The tower domes': t('The tower domes'), 'The left wing': t('The left wing'),
  'The right wing': t('The right wing'), 'The tiled roofs': t('The tiled roofs'), 'The hanging lamps': t('The hanging lamps'), 'The bands of tiles': t('The bands of tiles'),
  'The left dome': t('The left dome'), 'The right dome': t('The right dome'), 'The balconies': t('The balconies'), 'The roof kiosks': t('The roof kiosks'),
  'The crown of the walls': t('The crown of the walls'), 'The left pavilion': t('The left pavilion'), 'The right pavilion': t('The right pavilion'),
  'The pavilion domes': t('The pavilion domes'), 'The marble floor': t('The marble floor'), 'The cypress pots': t('The cypress pots'),
  'The fountains in the pools': t('The fountains in the pools'), 'The climbing roses': t('The climbing roses'), 'The roof gardens': t('The roof gardens'),
  'The great tile panel': t('The great tile panel'), 'The gold edges': t('The gold edges'), 'The lights of the palace': t('The lights of the palace'),
  // the buildings a student chooses (garden/model.js BUILDS), and what comes when nothing is left to build
  'The garden pavilion': t('The garden pavilion'), 'An open place to sit, with arches, cushions and lamps.': t('An open place to sit, with arches, cushions and lamps.'),
  'The stone platform': t('The stone platform'), 'The pillars and arches': t('The pillars and arches'), 'The roof': t('The roof'), 'The carved rail': t('The carved rail'),
  'The lamps and cushions': t('The lamps and cushions'),
  'The library': t('The library'), 'A tall window of coloured glass, with shelves of books behind it.': t('A tall window of coloured glass, with shelves of books behind it.'),
  'The foundation': t('The foundation'), 'The walls': t('The walls'), 'The tall window': t('The tall window'), 'The shelves of books': t('The shelves of books'),
  'The reading bench': t('The reading bench'),
  'The gate house': t('The gate house'), 'A great arch with wooden gates and a room above it.': t('A great arch with wooden gates and a room above it.'),
  'The two piers': t('The two piers'), 'The wooden gates': t('The wooden gates'), 'The upper room': t('The upper room'), 'The roofs and lamps': t('The roofs and lamps'),
  'The orangery': t('The orangery'), 'A house of glass where orange trees grow.': t('A house of glass where orange trees grow.'),
  'The low wall': t('The low wall'), 'The white frame': t('The white frame'), 'The glass walls': t('The glass walls'), 'The glass roof': t('The glass roof'),
  'The orange trees': t('The orange trees'), 'The lamps inside': t('The lamps inside'),
  'The water wheel': t('The water wheel'), 'A great wooden wheel that lifts water and turns all day.': t('A great wooden wheel that lifts water and turns all day.'),
  'The stone basin': t('The stone basin'), 'The stone tower': t('The stone tower'), 'The great wheel': t('The great wheel'), 'The clay jars': t('The clay jars'),
  'The flowing water': t('The flowing water'),
  'A new part': t('A new part'), 'A new building': t('A new building'), 'A pot of flowers': t('A pot of flowers'),
  // the class garden, the bay (garden/commons.js LAKE)
  'the bay': t('the bay'), 'the wildflowers': t('the wildflowers'), 'the footpath': t('the footpath'), 'the rowing boat': t('the rowing boat'),
  'the stone footbridge': t('the stone footbridge'), 'the dry stone walls': t('the dry stone walls'), 'the waterfall': t('the waterfall'), 'the jetty': t('the jetty'),
  'the house on the island': t('the house on the island'), 'the red barn': t('the red barn'), 'the fishing boat': t('the fishing boat'),
  'the village by the water': t('the village by the water'), 'the hot spring': t('the hot spring'), 'the home in the cliff': t('the home in the cliff'),
  'the cliff steps and a hidden beach': t('the cliff steps and a hidden beach'), 'the terraced fields': t('the terraced fields'), 'the little plane': t('the little plane'),
  'lights in the windows': t('lights in the windows'), 'the hot-air balloons': t('the hot-air balloons'), 'smoke from the mountain': t('smoke from the mountain'),
  'the ship on the sea': t('the ship on the sea'), 'water that shimmers at night': t('water that shimmers at night'), 'the glow of the volcano': t('the glow of the volcano'),
  // the colours of a lantern on the bay (garden/lake-art.js HUES)
  'Gold': t('Gold'), 'Rose': t('Rose'), 'Sky': t('Sky'), 'Mint': t('Mint'), 'Violet': t('Violet'), 'Pearl': t('Pearl'),
  // the colours of a garden (garden/looks.js LOOKS): the parts, then the choices
  'Palace walls': t('Palace walls'), 'Domes': t('Domes'), 'Roofs': t('Roofs'), 'Door': t('Door'), 'Lantern glass': t('Lantern glass'), 'Flower beds': t('Flower beds'),
  'Roses': t('Roses'), 'Paths': t('Paths'), 'Fountain tiles': t('Fountain tiles'), 'View': t('View'), 'Season': t('Season'), 'Night sky': t('Night sky'),
  'Sand': t('Sand'), 'Whitewash': t('Whitewash'), 'Honey': t('Honey'), 'Sage': t('Sage'), 'Copper': t('Copper'), 'Silver': t('Silver'), 'Green copper': t('Green copper'),
  'Terracotta': t('Terracotta'), 'Emerald': t('Emerald'), 'Azure': t('Azure'), 'Slate': t('Slate'), 'Walnut': t('Walnut'), 'Teal': t('Teal'), 'Green': t('Green'),
  'Blue': t('Blue'), 'Red': t('Red'), 'Amber': t('Amber'), 'Ruby': t('Ruby'), 'Sapphire': t('Sapphire'), 'Mixed': t('Mixed'), 'White': t('White'), 'Pink': t('Pink'),
  'Yellow': t('Yellow'), 'Purple': t('Purple'), 'Rose gravel': t('Rose gravel'), 'Pale stone': t('Pale stone'), 'Ochre': t('Ochre'), 'Grey stone': t('Grey stone'),
  'Olive hills': t('Olive hills'), 'Sea coast': t('Sea coast'), 'Desert’s edge': t('Desert’s edge'), 'Snowy mountains': t('Snowy mountains'),
  'Today’s season': t('Today’s season'), 'Spring': t('Spring'), 'Summer': t('Summer'), 'Fall': t('Fall'), 'Winter': t('Winter'),
  'A new one each night': t('A new one each night'), 'Sunset glow': t('Sunset glow'), 'Blue and pearl': t('Blue and pearl'),
  // the tabs of Garden colours (view-portal.js LOOK_PARTS) that are not a name above
  'Night': t('Night'), 'Walls': t('Walls'), 'Roof': t('Roof'), 'Lanterns': t('Lanterns'), 'Flowers': t('Flowers'), 'Fountains': t('Fountains'),
  // what is hidden in the grass (garden/play.js FINDS)
  'a blue star tile': t('a blue star tile'), 'a sea shell': t('a sea shell'), 'a brass key': t('a brass key'), 'a small compass': t('a small compass'),
  'a glass marble': t('a glass marble'), 'a spinning top': t('a spinning top'), 'an acorn': t('an acorn'), 'a green gem': t('a green gem'),
  'an hourglass': t('an hourglass'), 'a spyglass': t('a spyglass'), 'a little lantern': t('a little lantern'), 'a tea glass': t('a tea glass'),
  // what the road of garden days brings to the lawn (garden/gifts.js)
  'A bowl of floating candles': t('A bowl of floating candles'), 'A wind vane': t('A wind vane'), 'Sunflowers that follow the sun': t('Sunflowers that follow the sun'),
  'A tree cut into rounds': t('A tree cut into rounds'), 'A sundial that tells the time': t('A sundial that tells the time'), 'A hammock': t('A hammock'),
  'An arch of climbing flowers': t('An arch of climbing flowers'), 'A lily pond': t('A lily pond'), 'Wind chimes': t('Wind chimes'),
  'A globe of turning rings': t('A globe of turning rings'), 'A string of coloured lights': t('A string of coloured lights'),
  'A tea table with cushions': t('A tea table with cushions'), 'A telescope for the stars': t('A telescope for the stars'), 'Dancing water': t('Dancing water'),
  'The great star lantern': t('The great star lantern'), 'Paper lanterns for the sky': t('Paper lanterns for the sky'),
  'A silver mirror globe': t('A silver mirror globe'), 'The golden garden gate': t('The golden garden gate'),
  // kinds of homework (week.js GOAL_KINDS, the games' names)
  'Good deed': t('Good deed'), 'Short answer': t('Short answer'), 'Game': t('Game'), 'Memorise': t('Memorise'),
  'Two baskets': t('Two baskets'), 'Fill the gaps': t('Fill the gaps'), 'Match the pairs': t('Match the pairs'), 'Put in order': t('Put in order'),
  'Quick quiz': t('Quick quiz'), 'Unscramble': t('Unscramble'),
  // the prayers (prayer.js LABEL) and the Islamic months (hijri.js MONTHS): everyday names
  'Fajr': t('Fajr'), 'Sunrise': t('Sunrise'), 'Dhuhr': t('Dhuhr'), 'Asr': t('Asr'), 'Maghrib': t('Maghrib'), 'Isha': t('Isha'),
  'Muharram': t('Muharram'), 'Safar': t('Safar'), 'Rabi\' al-Awwal': t('Rabi\' al-Awwal'), 'Rabi\' al-Thani': t('Rabi\' al-Thani'),
  'Jumada al-Ula': t('Jumada al-Ula'), 'Jumada al-Akhirah': t('Jumada al-Akhirah'), 'Rajab': t('Rajab'), 'Sha\'ban': t('Sha\'ban'), 'Ramadan': t('Ramadan'),
  'Shawwal': t('Shawwal'), 'Dhul-Qa\'dah': t('Dhul-Qa\'dah'), 'Dhul-Hijjah': t('Dhul-Hijjah'),
  // the seasons as garden/season.js names them
  'spring': t('spring'), 'summer': t('summer'), 'fall': t('fall'), 'winter': t('winter'),
  // the words a garden keeps for what grew a thing when no goal's title did (hub.js WHY and said())
  'A surprise seed': t('A surprise seed'), 'Every goal of the week': t('Every goal of the week'), 'Every goal of the day': t('Every goal of the day'),
  'Coming to the halaqah': t('Coming to the halaqah'), 'Homework': t('Homework'), 'Question of the day': t('Question of the day'),
});
// A translated sentence with markup in it: put(t('Open {host} in Safari.'), { host: html`<b>${host}</b>` }) gives the pieces for html``,
// the sentence's own words as plain text (escaped) and each {name} as the markup given for it.
export const put = (s, v) => String(s).split(/(\{\w+\})/).filter(p => p !== '').map(p => { const k = /^\{(\w+)\}$/.exec(p); return k && Object.prototype.hasOwnProperty.call(v, k[1]) ? v[k[1]] : p; });
// The Islamic date (hijri.js) in the page's language.
export const hijriText = h => (lang() === 'en' ? h.text : t('{day} {month} {year}', { day: h.day, month: nm(h.name), year: h.year }));
// How long ago (ui.js timeAgo, in the page's language).
export function ago(ts, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return t('just now');
  if (s < 3600) return tn(Math.round(s / 60), '{n} minute ago', '{n} minutes ago');
  if (s < 86400) return tn(Math.round(s / 3600), '{n} hour ago', '{n} hours ago');
  return dayIn(ts, { day: 'numeric', month: 'short', year: 'numeric' });
}
const lc = s => (lang() === 'en' ? String(s).toLowerCase() : String(s).toLocaleLowerCase(lang()));
// A thing on the road of garden days (garden/gifts.js), whose English `name` is 'A new view: olive hills', 'A night sky: violet',
// 'Palace walls: sand' or a thing's own name. how: '' as it is; 'new' after "New: " (hub.js); 'small' under its little picture.
export function giftName(x, how) {
  if (lang() === 'en') return how === 'new' ? x.name.replace(/^A (new view|night sky): /, (m, w) => w + ': ') : how === 'small' ? (x.kind === 'view' ? x.name.replace('A new view: ', '') : x.kind === 'night' ? x.name.replace('A night sky: ', 'Night: ') : x.name) : x.name;
  if (x.kind === 'thing') return nm(x.name);
  const L = LOOKS[x.part], p = L && L.pick.find(q => q.id === x.id);
  if (!p) return x.name;
  const n = lc(nm(p.name));
  if (x.kind === 'view') return how === 'small' ? n : how === 'new' ? t('new view: {name}', { name: n }) : t('A new view: {name}', { name: n });
  if (x.kind === 'night') return how === 'small' ? t('Night: {name}', { name: n }) : how === 'new' ? t('night sky: {name}', { name: n }) : t('A night sky: {name}', { name: n });
  return t('{part}: {name}', { part: nm(L.name), name: n });
}
let table = null, made = '';
// A name of the garden, or anything the table above knows, in the page's language; anything else as it is.
export function nm(en) {
  if (lang() === 'en' || typeof en !== 'string') return en;
  const sig = lang() + '|' + t('Olive tree') + '|' + t('Fajr');      // (the class pack may come after the base file: then the table is made again)
  if (sig !== made) { table = NAMES(); made = sig; }
  return Object.prototype.hasOwnProperty.call(table, en) ? table[en] : en;
}

// What the sign-in (db-firebase.js, db-local.js) answers, in the page's language: they speak English.
const AUTH = () => ({
  'That email and password do not match.': t('That email and password do not match.'),
  'That email already has an account here. Sign in instead.': t('That email already has an account here. Sign in instead.'),
  'That email already has an account here. Sign in with your email and password.': t('That email already has an account here. Sign in with your email and password.'),
  'That does not look like an email address.': t('That does not look like an email address.'),
  'Choose a longer password.': t('Choose a longer password.'),
  'Too many tries. Wait a few minutes and try again.': t('Too many tries. Wait a few minutes and try again.'),
  'No connection. Check the internet and try again.': t('No connection. Check the internet and try again.'),
  'The Google window was blocked. Allow pop-ups for this site, then try again.': t('The Google window was blocked. Allow pop-ups for this site, then try again.'),
  'The Google window was closed before you finished. Try again.': t('The Google window was closed before you finished. Try again.'),
  'This site’s address is not on the list allowed for Google sign-in yet. Use your email and a password.': t('This site’s address is not on the list allowed for Google sign-in yet. Use your email and a password.'),
  'Google sign-in is not switched on for this site. Use your email and a password.': t('Google sign-in is not switched on for this site. Use your email and a password.'),
  'Google sign-in only works once the site is online. Use an email and a password here.': t('Google sign-in only works once the site is online. Use an email and a password here.'),
  'That did not work. Try again.': t('That did not work. Try again.'),
  'Sign in first.': t('Sign in first.'),
  'Type a name.': t('Type a name.'),
  'That name is too long: use 24 letters or fewer.': t('That name is too long: use 24 letters or fewer.'),
  'Your name could not be saved. Check the internet connection and try again.': t('Your name could not be saved. Check the internet connection and try again.'),
  'The organizer’s account cannot be deleted.': t('The organizer’s account cannot be deleted.'),
  'That password does not match.': t('That password does not match.'),
  'Not everything could be removed. Check the internet connection and try again.': t('Not everything could be removed. Check the internet connection and try again.'),
  'Your things are removed, but your sign-in could not be. Check the internet connection and try again.': t('Your things are removed, but your sign-in could not be. Check the internet connection and try again.'),
});
export const authSay = e => { if (!e || lang() === 'en') return e; const m = AUTH(); return Object.prototype.hasOwnProperty.call(m, e) ? m[e] : e; };
