// Checks that every code file of the site reads as JavaScript before an upload (PLAN A5: one straight
// apostrophe stopped the whole Help page from loading). tools/deploy.ps1 runs it and stops the upload if it fails.
// Run: $env:PKG_EXECPATH='PKG_INVOKE_NODEJS'; & '.\firebase-tool\firebase-tools-win.exe' tools\check-syntax.js [project folder]
// What it checks, in app/js (every folder), app/lang, app/sw.js and app/config.js:
//   1. each file parses as an ES module (V8's own parser through vm.SourceTextModule: only parsed, never run, so no
//      app code executes here);
//   2. none uses ??, ?., ??=, ||= or &&= in code (the project's Safari 16 rule). A place that looks like one is
//      tested by changing those characters to @@ and parsing again: inside a string, comment, regular expression
//      or template text the file still parses, in code it cannot. So there are no false alarms from text.
// Exits 1 and lists every problem, or prints "syntax ok" and exits 0.
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');

// vm.SourceTextModule exists only with --experimental-vm-modules: start again with it (once).
if (typeof vm.SourceTextModule !== 'function') {
  if (process.env.SITE_SYNTAX_AGAIN) { console.log('check-syntax: this Node has no vm.SourceTextModule; cannot check'); process.exit(2); }
  const r = cp.spawnSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', __filename, ...process.argv.slice(2)],
    { stdio: 'inherit', env: { ...process.env, SITE_SYNTAX_AGAIN: '1' } });
  process.exit(r.status === null ? 2 : r.status);
}

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const files = [];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p); else if (e.name.endsWith('.js')) files.push(p);
  }
}
walk(path.join(root, 'app', 'js')); walk(path.join(root, 'app', 'lang'));      // (app/lang: the language files, i18n.js)
for (const f of ['sw.js', 'config.js']) { const p = path.join(root, 'app', f); if (fs.existsSync(p)) files.push(p); }

// The parser above does not say where; `node --check` on a copy named .mjs does (only for a file that failed).
function lineAt(src) {
  const tmp = path.join(require('os').tmpdir(), `halaqah-check-${process.pid}.mjs`);
  try {
    fs.writeFileSync(tmp, src);
    const r = cp.spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
    const m = String(r.stderr || '').match(/\.mjs:(\d+)/);
    return m ? ':' + m[1] : '';
  } catch (err) { return ''; } finally { try { fs.unlinkSync(tmp); } catch (err) { /* gone already */ } }
}
const parses = src => { try { new vm.SourceTextModule(src); return null; } catch (err) { return err; } };
const lineOf = (src, i) => src.slice(0, i).split('\n').length;
const problems = [];
for (const f of files) {
  const name = path.relative(root, f).replace(/\\/g, '/');
  const src = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
  const err = parses(src);
  if (err) {
    problems.push(`${name}${lineAt(src)}: ${err.name}: ${err.message}`);
    continue;
  }
  const re = /\?\?|\?\.(?![0-9])|\|\|=|&&=/g;
  let m;
  while ((m = re.exec(src))) {
    if (!parses(src.slice(0, m.index) + '@@' + src.slice(m.index + 2))) continue; // text, not code
    problems.push(`${name}:${lineOf(src, m.index)}: uses ${m[0]} (not allowed: Safari 16 rule in CLAUDE.md)`);
  }
}

if (problems.length) {
  console.log(`check-syntax: ${problems.length} problem${problems.length === 1 ? '' : 's'} in ${files.length} files`);
  for (const p of problems) console.log('  ' + p);
  process.exit(1);
}
console.log(`syntax ok (${files.length} files)`);
