// One data store for every screen. It is the online store when config.js has hosting
// settings, and the "this browser only" store otherwise (or when the address has ?local=1,
// which Rehearsal uses).
import { readConfig } from './sure.js';

export const db = {};
export const query = new URLSearchParams(location.search);

// The practice copy is only for Rehearsal's little screens. On the real site a whole window of it (left open from an older version) goes back to the site itself.
const real = /\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
if (query.has('local') && window.top === window && real) location.replace(location.pathname + '#/');

export async function initDb() {
  let cfg = null;
  if (!query.has('local')) {
    // The practice store is for a site with no settings. A config.js that could not be fetched is a connection problem: it is tried
    // again, then this fails and main.js says so. (Taken for "no settings", it put a phone on the practice store, where every code
    // is "no halaqah" until the page is loaded afresh.) On the real addresses even "no such file" is not believed.
    cfg = await readConfig({
      load: n => (n ? import('../config.js?again=' + n) : import('../config.js')),
      missing: () => (real ? false : fetch(new URL('../config.js', import.meta.url), { cache: 'no-store' }).then(r => r.status === 404, () => false)),
    });
  }
  let impl;
  if (cfg && cfg.apiKey) impl = await (await import('./db-firebase.js')).createFirebaseDb(cfg);
  else impl = await (await import('./db-local.js')).createLocalDb();      // (fetched only here: the real site never needs it)
  Object.assign(db, impl);
  for (const k of ['set', 'update', 'remove', 'push']) { const f = impl[k]; db[k] = (path, ...rest) => { written(k, path, rest[0]); const done = f(path, ...rest); if (done && done.then) done.then(null, () => forget(path)); return done; }; }
}

// What a page read last, so that a page one comes back to stands there at once and not after another question to the server: the newest
// is asked for all the same, and shown when it comes. Only what a page asks to have remembered (watch(…, true)), one value for each place,
// only for the same account and only in memory. Whatever is written from here is
// written into what is remembered too (or forgotten, when it is not known exactly or was refused), so what one has just changed is never shown as it was before.
//   seen(path)   what was there, null when there was nothing, undefined when it is not known
const last = new Map();
let lastOf = '';
export const whose = () => { let u = ''; try { u = db.uid() || ''; } catch { /* nobody yet */ } if (u !== lastOf) { last.clear(); lastOf = u; } return u; };
const tidy = path => String(path || '').split('/').filter(Boolean).join('/');
// of: who asked for it (whose(), taken before asking): an answer that comes when somebody else has signed in meanwhile is not kept as theirs.
export function note(path, v, of) { const u = whose(); if (of === undefined || of === u) last.set(tidy(path), v); }
// Another person, another role, a tick given or taken (main.js whoChanged): nothing that was read before counts any more.
export function forgetAll() { last.clear(); }
function forget(path) { const p = tidy(path); for (const k of [...last.keys()]) if (!p || k === p || k.startsWith(p + '/') || p.startsWith(k + '/')) last.delete(k); }
function written(how, path, v) {
  if (!last.size) return;
  const p = tidy(path);
  if (how === 'push') { forget(p); return; }
  if (how === 'update') { for (const k of Object.keys(v || {})) written('set', p + '/' + k, v[k]); return; }
  for (const k of [...last.keys()]) {
    if (k !== p && k.startsWith(p + '/')) { last.delete(k); continue; }
    if (k !== p && !p.startsWith(k + '/')) continue;
    let now = null;
    try { const text = how === 'remove' || v == null ? '' : JSON.stringify(v); if (/"\.sv"/.test(text)) { last.delete(k); continue; } now = text ? JSON.parse(text) : null; } catch { last.delete(k); continue; }
    last.set(k, put(last.get(k), p.slice(k.length).split('/').filter(Boolean), now));
  }
}
// A copy of o with the value v at the place `way` in it (null: nothing there any more). Only what lies on the way is copied: a page may still be showing the old one.
function put(o, way, v) {
  if (!way.length) return v;
  const c = Array.isArray(o) ? o.slice() : { ...(o && typeof o === 'object' ? o : {}) }, x = put(c[way[0]], way.slice(1), v);
  if (x == null) delete c[way[0]]; else c[way[0]] = x;
  return Object.keys(c).length ? c : null;
}
export function seen(path) {
  whose();
  const p = tidy(path).split('/');
  for (let n = p.length; n > 0; n--) {      // (the place itself, or one that it lies in)
    const k = p.slice(0, n).join('/');
    if (last.has(k)) { let v = last.get(k); for (const s of p.slice(n)) v = v == null ? null : v[s]; return v === undefined ? null : v; }
  }
  return undefined;
}

// A group of live subscriptions that a screen opens and closes together.
// watch(name, path, cb) replaces whatever was being watched under that name. keep: what comes is remembered for the next visit (seen).
export function scope() {
  const m = new Map();
  return {
    watch(name, path, cb, keep) {
      const cur = m.get(name);
      if (cur && cur.path === path) return;
      if (cur) cur.off();
      if (!path) { m.delete(name); return; }
      const of = keep ? whose() : '';
      m.set(name, { path, off: db.on(path, keep ? v => { note(path, v, of); cb(v); } : cb) });
    },
    clear() { for (const v of m.values()) v.off(); m.clear(); },
  };
}
