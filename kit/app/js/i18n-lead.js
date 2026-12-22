// Sentences only a teacher ever sees, written in a file that phones load too (a game's module holds its phone screen, its form in
// the lesson builder and its buttons on the remote). tl('…') and tln(n, '…', '…') work exactly like t() and tn() (i18n.js: read its
// header), but tools/lang-check.js puts their sentences in the `lead` pack (app/lang/CODE-lead.js), which only the teacher's pages
// fetch, so a guest's team phone never downloads them. On a phone they simply give the English, and are never shown there.
// In a file that is wholly a teacher's page, write `// words: lead` near its top and use plain t() / tn() instead.
export { t as tl, tn as tln } from './i18n.js';
