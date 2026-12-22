// The colours a student can choose for their own garden. One list, used by the page (the "Colours"
// sheet shows `name` and `hex`) and by the drawing code (which paints each `id` in its own shades).
// What is saved is garden/UID/look = { wall: 'sage', lamp: 'ruby', ... }: only ids, and only the ones
// that differ from the first choice. NEVER rename or remove an id (gardens saved with it would lose
// their colour); adding one at the end of a list is fine. The first id of each part is the look every
// garden had before colours could be chosen.
export const LOOKS = {
  wall: { name: 'Palace walls', pick: [
    { id: 'sand', name: 'Sand', hex: '#e8d2ad' },
    { id: 'white', name: 'Whitewash', hex: '#f3efe6' },
    { id: 'honey', name: 'Honey', hex: '#e5bd7a' },
    { id: 'rose', name: 'Rose', hex: '#e3b3a4' },
    { id: 'sage', name: 'Sage', hex: '#c3cdae' },
    { id: 'sky', name: 'Sky', hex: '#bcd0dc' }] },
  // added (HANDOFF.md 11.2, G2): the metal of the palace's domes and spires, and of the
  // other buildings' (palace-metal.js paints it, mirroring the sky of the hour)
  dome: { name: 'Domes', pick: [
    { id: 'gold', name: 'Gold', hex: '#dba63a', sw: 'linear-gradient(160deg, #fff1c2 0 12%, #e2ae45 30%, #8a5c1c 52%, #f0c766 70%, #a8752a)' },   // sw: shining, like the metal itself
    { id: 'copper', name: 'Copper', hex: '#c4714a', sw: 'linear-gradient(160deg, #ffdcc6 0 12%, #cf7f56 30%, #6e3420 52%, #e09a74 70%, #924a2e)' },
    { id: 'silver', name: 'Silver', hex: '#c3cad3', sw: 'linear-gradient(160deg, #ffffff 0 12%, #ccd4dd 30%, #69737f 52%, #e4eaf0 70%, #8d98a4)' },
    { id: 'green', name: 'Green copper', hex: '#6fae97', sw: 'linear-gradient(160deg, #cfeadd 0 12%, #7fbba4 30%, #3f7766 52%, #93cbb5 70%, #578f7c)' }] },
  roof: { name: 'Roofs', pick: [
    { id: 'terracotta', name: 'Terracotta', hex: '#c0603c' },
    { id: 'emerald', name: 'Emerald', hex: '#2f7d5b' },
    { id: 'azure', name: 'Azure', hex: '#3d7fb5' },
    { id: 'slate', name: 'Slate', hex: '#5e6b78' },
    { id: 'gold', name: 'Gold', hex: '#c99a3a' }] },
  door: { name: 'Door', pick: [
    { id: 'walnut', name: 'Walnut', hex: '#6b4226' },
    { id: 'teal', name: 'Teal', hex: '#1f6f72' },
    { id: 'green', name: 'Green', hex: '#2f6a3d' },
    { id: 'blue', name: 'Blue', hex: '#2c4f8a' },
    { id: 'red', name: 'Red', hex: '#8e2f2a' }] },
  lamp: { name: 'Lantern glass', pick: [
    { id: 'amber', name: 'Amber', hex: '#ffbf5a' },
    { id: 'emerald', name: 'Emerald', hex: '#59d79a' },
    { id: 'ruby', name: 'Ruby', hex: '#ff6b6b' },
    { id: 'sapphire', name: 'Sapphire', hex: '#6aa8ff' },
    { id: 'violet', name: 'Violet', hex: '#b58cff' },
    { id: 'pearl', name: 'Pearl', hex: '#fff3d6' }] },
  bloom: { name: 'Flower beds', pick: [
    { id: 'mixed', name: 'Mixed', hex: '#e86a8a' },
    { id: 'white', name: 'White', hex: '#ffffff' },
    { id: 'pink', name: 'Pink', hex: '#f29bb8' },
    { id: 'red', name: 'Red', hex: '#d8413b' },
    { id: 'yellow', name: 'Yellow', hex: '#f3c93f' },
    { id: 'purple', name: 'Purple', hex: '#8f6fd1' }] },
  rose: { name: 'Roses', pick: [
    { id: 'mixed', name: 'Mixed', hex: '#e9648f' },
    { id: 'red', name: 'Red', hex: '#c62f3b' },
    { id: 'pink', name: 'Pink', hex: '#f08fb0' },
    { id: 'white', name: 'White', hex: '#fbf6ee' },
    { id: 'yellow', name: 'Yellow', hex: '#f2cf5a' }] },
  // added (HANDOFF.md 10.2, P1.4): the gravel of the paths in every land (ground.js),
  // and the band of tiles round each fountain (build.js; 'mixed' = the three colours fountains always had)
  path: { name: 'Paths', pick: [
    { id: 'sand', name: 'Sand', hex: '#e4d6b0' },
    { id: 'rose', name: 'Rose gravel', hex: '#e3c3b0' },
    { id: 'pale', name: 'Pale stone', hex: '#ece8dc' },
    { id: 'ochre', name: 'Ochre', hex: '#dcb978' },
    { id: 'grey', name: 'Grey stone', hex: '#c3c5c2' }] },
  pool: { name: 'Fountain tiles', pick: [
    { id: 'mixed', name: 'Mixed', hex: '#2a8f8c', sw: 'conic-gradient(#2f62a3 0 33%, #2a8f8c 0 67%, #bf5f3c 0)' },   // sw: how its swatch is painted (all three)
    { id: 'blue', name: 'Blue', hex: '#2f62a3' },
    { id: 'teal', name: 'Teal', hex: '#2a8f8c' },
    { id: 'terracotta', name: 'Terracotta', hex: '#bf5f3c' },
    { id: 'green', name: 'Green', hex: '#3b7d52' }] },
  // added (HANDOFF.md 10.2, PART 1C): what lies beyond the walls (views.js). `own`: there is no
  // first choice everyone shares; a garden without a saved view has the one its student's id gives (viewFor), and
  // whatever the student chooses is always saved.
  view: { name: 'View', own: true, pick: [
    { id: 'hills', name: 'Olive hills', hex: '#8fa765', sw: 'linear-gradient(165deg, #a9d0ea 0 34%, #8ba3b4 35% 45%, #9db56b 46% 68%, #6c8c4e 69%)' },
    { id: 'coast', name: 'Sea coast', hex: '#2f86ae', sw: 'linear-gradient(172deg, #bfe0f0 0 40%, #2f86ae 41% 72%, #ecd7a8 73%)' },
    { id: 'desert', name: 'Desert’s edge', hex: '#e2b67c', sw: 'linear-gradient(160deg, #b9d9ea 0 36%, #cf9170 37% 50%, #f0cd93 51% 72%, #dba968 73%)' },
    { id: 'peaks', name: 'Snowy mountains', hex: '#dfe8f4', sw: 'linear-gradient(150deg, #9cc6e8 0 32%, #ffffff 33% 52%, #8e9bb0 53% 66%, #4f7d5c 67%)' }] },
  // added (HANDOFF.md 18): the night sky (night.js paints each id). The first: the sky changes from night to night.
  // added (HANDOFF.md 32): the season of the garden (season.js paints it). The first follows the calendar.
  season: { name: 'Season', pick: [
    { id: 'real', name: 'Today’s season', hex: '#8fb56a', sw: 'conic-gradient(#f3a9c2 0 25%, #4f9a4c 0 50%, #d9822f 0 75%, #eef4fb 0)' },
    { id: 'spring', name: 'Spring', hex: '#f3a9c2', sw: 'linear-gradient(170deg, #bfe3f5 0 30%, #f6b6cc 31% 60%, #8fcf5c 61%)' },
    { id: 'summer', name: 'Summer', hex: '#4f9a4c', sw: 'linear-gradient(170deg, #8fcdf0 0 30%, #3f8a45 31% 60%, #79b556 61%)' },
    { id: 'fall', name: 'Fall', hex: '#d9822f', sw: 'linear-gradient(170deg, #c9dbe6 0 30%, #cf5a2a 31% 48%, #e5a038 49% 62%, #b3a24c 63%)' },
    { id: 'winter', name: 'Winter', hex: '#eef4fb', sw: 'linear-gradient(170deg, #b4c8de 0 30%, #6f6a6c 31% 42%, #ffffff 43% 70%, #dde8f5 71%)' }] },
  night: { name: 'Night sky', pick: [
    { id: 'each', name: 'A new one each night', hex: '#4a3f8a', sw: 'conic-gradient(from 20deg, #7a3fa0, #d9803f, #3a6ad0, #c0405e, #16204e, #7a3fa0)' },
    { id: 'violet', name: 'Violet', hex: '#7a3fa0', sw: 'linear-gradient(170deg, #120f2c 0 20%, #7d4bb0 55%, #d8a0b0 80%, #8a5a70)' },
    { id: 'ember', name: 'Sunset glow', hex: '#c06a48', sw: 'linear-gradient(170deg, #12174a 0 20%, #5a3a94 55%, #e08a4a 90%)' },
    { id: 'pearl', name: 'Blue and pearl', hex: '#3a5ad0', sw: 'linear-gradient(170deg, #12154e 0 20%, #3f5cd0 55%, #7ad0d0 95%)' },
    { id: 'rose', name: 'Rose', hex: '#c0405e', sw: 'linear-gradient(170deg, #07263a 0 20%, #d05a88 58%, #e8894a 95%)' },
    { id: 'silver', name: 'Silver', hex: '#16204e', sw: 'linear-gradient(170deg, #0d1336 0 30%, #a9b4dc 52%, #1c2756 72%)' }] },
};
export const LOOK_KEYS = Object.keys(LOOKS);

const known = (key, id) => typeof id === 'string' && LOOKS[key].pick.some(p => p.id === id);

// Is this choice the one that needs no saving (the first of its part)?
export const isFirst = (key, id) => !LOOKS[key].own && id === LOOKS[key].pick[0].id;

// A whole number 0..9999 out of a student's id: always the same one, and tells nothing about the id.
export function seedOf(uid) { let h = 2166136261; const s = String(uid || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) % 10000; }
// The view a garden starts with.
export const viewFor = uid => LOOKS.view.pick[seedOf(uid) % LOOKS.view.pick.length].id;
// The student's colours with the view filled in (also where the saved one is missing or not known here).
export const withView = (look, uid) => Object.assign({}, look, { view: look && known('view', look.view) ? look.view : viewFor(uid) });

// What to SAVE or send to the big screen: only known parts with a known id that is not the first choice.
export function cleanLook(raw) {
  const out = {};
  if (raw && typeof raw === 'object') for (const key of LOOK_KEYS) if (known(key, raw[key]) && !isFirst(key, raw[key])) out[key] = raw[key];
  return out;
}

// What to DRAW: every part filled in, the first choice where nothing (or nothing known) was chosen.
export function lookOf(raw) {
  const out = {};
  for (const key of LOOK_KEYS) out[key] = raw && typeof raw === 'object' && known(key, raw[key]) ? raw[key] : LOOKS[key].pick[0].id;
  return out;
}
