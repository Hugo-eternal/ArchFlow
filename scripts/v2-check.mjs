// One-shot V2 verification (v2-fix): patch block up to date, locale structure check, pack, legacy unit/golden, legacy E2E.
// Usage: npm run v2:check                  (all steps)
//        npm run v2:check -- --quick       (skip E2E)
//        npm run v2:check -- --e2e-only    (only the E2E step, e.g. after a run that already passed unit + golden)
//        npm run v2:check -- --verbose     (list every test, as before VS5)
//        npm run v2:check -- --changed --dry   (only print which tests --changed would run)
//        npm run v2:check -- --changed     (the quick check before a commit: patch block, locales, pack, then only the
//                                           unit / golden / E2E files that mention what changed since HEAD: a patch's
//                                           file name or @patch id, a tool page's name, or the test file itself)
// E2E runs on several workers (each test has its own browser context, so tests are independent);
// set V2_E2E_WORKERS=1 to run them one by one when a timing problem has to be ruled out.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';

const root = new URL('..', import.meta.url).pathname;
const quick = process.argv.includes('--quick');
const e2eOnly = process.argv.includes('--e2e-only');
const changed = process.argv.includes('--changed');
// Output: one dot per test and the full report of each failure (a passing full check prints a few dozen lines instead of
// about 700, which is what an agent reads back). --verbose keeps the per-test list.
const verbose = process.argv.includes('--verbose');
const unitRep = verbose ? [] : ['--reporter=dot'], e2eRep = verbose ? [] : ['--reporter=dot'];
// 2026-12-14 (reduced motion, 4 cores): 4 workers 234 s, 6 workers 211 s, 8 workers 218 s: a test waits for the page
// part of its time, so more workers than cores help a little (as for the unit tests)
const workers = process.env.V2_E2E_WORKERS || String(Math.max(1, Math.min(6, Math.floor(os.cpus().length * 1.5))));

// --changed: tests related to the files changed since HEAD (staged, unstaged and new)
function relatedTests() {
  const git = args => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
  const files = [...new Set([...git(['diff', '--name-only', 'HEAD']), ...git(['ls-files', '--others', '--exclude-standard'])])];
  const keys = new Set(), direct = new Set(), notes = [], engine = new Set(); let engineChanged = false;
  for (const f of files) {
    if (/^tests\/legacy\/(unit|golden)\/.*\.test\.js$|^tests\/legacy\/e2e\/.*\.spec\.js$/.test(f)) { direct.add(f); continue; }
    const base = f.split('/').pop().replace(/\.[^.]+$/, '');
    if (f.startsWith('legacy/patches/')) {
      keys.add(base);
      const id = /@patch\s+(\S+)/.exec(fs.existsSync(root + f) ? fs.readFileSync(root + f, 'utf8') : '')?.[1];
      if (id && id.length >= 3) keys.add(id);
    } else if (f.startsWith('legacy/tools/')) keys.add(base);
    else if (f.startsWith('tests/legacy/fixtures/')) keys.add('fixtures/' + f.split('/')[3]); // RB0: test files and golden outputs
    else if (/^tests\/legacy\/e2e\/[^/]+\.js$/.test(f)) keys.add('./' + f.split('/').pop()); // a module the specs import
    else if (f === 'legacy/app.zh-Hant.html') { const ks = engineKeys(git, f); if (ks.real) engineChanged = true; for (const k of ks) engine.add(k); }  // en mirrors zh-Hant line for line
    else if (f === 'legacy/app.en.html') { const ks = engineKeys(git, f, true); if (ks.real) engineChanged = true; for (const k of ks) engine.add(k); } // only its English messages differ
  }
  const tests = [];
  for (const [dir, kind] of [['tests/legacy/unit', 'unit'], ['tests/legacy/golden', 'unit'], ['tests/legacy/e2e', 'e2e']])
    for (const name of fs.readdirSync(root + dir)) if (/\.(test|spec)\.js$/.test(name)) tests.push({ f: `${dir}/${name}`, kind, text: fs.readFileSync(root + dir + '/' + name, 'utf8') });
  // engine names that most test files mention (render, model, select…) say nothing about which tests matter
  const engineUsed = [...engine].filter(k => { const n = tests.filter(t => t.text.includes(k)).length; return n > 0 && n <= tests.length * 0.08; });
  if (engineChanged) notes.push(`engine changed: names and message text in or around the changed code ${engineUsed.join(', ') || '—'}`
    + (engineUsed.length ? '' : ' (none is mentioned by a test: add the related tests by hand or run the full check)'));
  const out = { unit: new Set(), e2e: new Set() };
  for (const t of tests) if (direct.has(t.f) || [...keys, ...engineUsed].some(k => t.text.includes(k))) out[t.kind].add(t.f);
  for (const n of new Set(notes)) console.log('v2:check --changed: ' + n);
  console.log(`v2:check --changed: ${files.length} changed file(s); keys ${[...keys].join(', ') || '—'}`);
  return { unit: [...out.unit], e2e: [...out.e2e] };
}

// Engine lines are long (some hold hundreds of KB of minified code), so a changed line says little by itself. For each
// changed line take the part that differs (common prefix and suffix removed), the function it sits in (the last
// `function name(` / `name=function` / `name=(…)=>` before it) and the identifiers and CSS class names inside it.
// JS and DOM names (toString, querySelector, classList…) appear in many tests for other reasons
const DOM_NAMES = /^(querySelector(All)?|getElementById|addEventListener|removeEventListener|getAttribute|setAttribute|removeAttribute|hasAttribute|classList|textContent|innerHTML|outerHTML|appendChild|removeChild|insertBefore|createElement|createElementNS|preventDefault|stopPropagation|getBoundingClientRect|getComputedStyle|requestAnimationFrame|setTimeout|clearTimeout|dataset|parentNode|parentElement|firstChild|lastChild|nextSibling|previousSibling|children|childNodes|closest|contains|matches|focus|scrollIntoView|offsetWidth|offsetHeight|clientWidth|clientHeight|innerText|setProperty|removeProperty|getPropertyValue|toLowerCase|toUpperCase|localeCompare|toFixed|padStart|startsWith|endsWith|replaceAll|fromEntries|isArray|parseFloat|parseInt|getTime|toISOString|structuredClone|JSON|Promise)$/;
const BUILTIN = w => DOM_NAMES.test(w) || [Object.prototype, Array.prototype, String.prototype, Number.prototype, Promise.prototype, Map.prototype, Set.prototype, Date.prototype, Function.prototype, Math, Object, Array].some(o => w in o);

function engineKeys(git, file, textOnly = false) {
  const diff = spawnSync('git', ['diff', '-U0', 'HEAD', '--', file], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout;
  const oldLines = spawnSync('git', ['show', 'HEAD:' + file], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\n');
  const newLines = fs.readFileSync(root + file, 'utf8').split('\n');
  const keys = new Set();
  // VR2: the tool pages embedded as text (data-af-embed) and the patch block (<script id="v2-fix">) are generated from
  // legacy/tools/ and legacy/patches/, whose own names already pick the tests; reading them as engine code pulled in
  // dozens of unrelated specs for any change to one small tool
  const generated = lines => { const out = new Uint8Array(lines.length + 1); let on = false;
    lines.forEach((l, i) => { if (!on && /^<script (type="text\/plain" data-af-embed=|id="v2-fix">)/.test(l)) on = true; if (on) out[i + 1] = 1; if (on && /<\/script>\s*$/.test(l)) on = false; });
    return out; };
  const genOld = generated(oldLines), genNew = generated(newLines);
  const fnBefore = (text, at) => {
    const head = text.slice(Math.max(0, at - 20000), at);
    let m, last = null;
    for (const re of [/function\s+([A-Za-z_$][\w$]*)\s*\(/g, /([A-Za-z_$][\w$]{3,})\s*=\s*(?:async\s*)?(?:function\b|\([^()]*\)\s*=>)/g])
      while ((m = re.exec(head))) if (!last || m.index > last.i) last = { i: m.index, name: m[1] };
    return last?.name;
  };
  // VS35: a change to a message (only text inside a string) has no names; tests that check the message by its words
  // still need to run (VS33 changed a load-failure message and only the full check found the unit test expecting it)
  const phrases = region => {
    for (const q of region.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`/g) || [])
      for (const part of q.slice(1, -1).split(/[，。；：、！？（）「」,.;:!?()"'`$<>{}\[\]]+/)) {
        const t = part.trim();
        if (/[\u4e00-\u9fff]{4,}/.test(t) && t.length >= 4) keys.add(t.slice(0, 24));
        else if (/^[A-Za-z][A-Za-z0-9 -]{10,}$/.test(t) && t.split(' ').length >= 3 && !/^(return|throw|const|let|var|new|typeof|function|await|if|else) /.test(t)) keys.add(t.slice(0, 40));
      }
  };
  const words = region => {
    for (const w of region.match(/[A-Za-z_$][\w$]{4,}/g) || []) if (/[a-z][A-Z]|^af|^v2f/.test(w) && !BUILTIN(w)) keys.add(w);
    for (const c of region.match(/\b(?:af\d*|v2f)-[\w-]{3,}/g) || []) keys.add(c);
  };
  for (const h of diff.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    const [o, oc, n, nc] = [+h[1], h[2] === undefined ? 1 : +h[2], +h[3], h[4] === undefined ? 1 : +h[4]];
    for (let k = 0; k < Math.max(oc, nc); k++) {
      if ((k >= oc || genOld[o + k]) && (k >= nc || genNew[n + k])) continue;
      keys.real = true;
      const a = k < oc ? oldLines[o - 1 + k] : '', b = k < nc ? newLines[n - 1 + k] : '';
      let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++;
      let s = 0; while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
      for (const [text, end] of [[a, a.length - s], [b, b.length - s]]) {
        if (!text) continue;
        // the strings the change touches: widen to the quotes around it
        const q0 = Math.max(text.lastIndexOf("'", p - 1), text.lastIndexOf('"', p - 1), text.lastIndexOf('`', p - 1));
        const qs = [text.indexOf("'", end), text.indexOf('"', end), text.indexOf('`', end)].filter(i => i >= 0);
        phrases(text.slice(Math.max(0, q0, p - 400), Math.min(text.length, qs.length ? Math.min(...qs) + 1 : end, end + 400)));
        if (textOnly) continue;
        const name = fnBefore(text, p); if (name) keys.add(name);
        words(text.slice(Math.max(0, p - 80), Math.min(text.length, end + 80)));
      }
    }
  }
  return keys;
}

const steps = [];
if (changed) {
  steps.push(['patch block', 'node', ['tools/patches.mjs', '--check']]);
  if (fs.existsSync(root + 'tools/check-locales.mjs')) steps.push(['locale structure', 'node', ['tools/check-locales.mjs']]);
  steps.push(['pack index.html', 'node', ['tools/pack.mjs']]);
  const rel = relatedTests();
  if (process.argv.includes('--dry')) { console.log([...rel.unit, ...rel.e2e].join('\n') || '(none)'); process.exit(0); }
  if (rel.unit.length) steps.push([`related unit/golden (${rel.unit.length})`, 'npx', ['vitest', 'run', '--config', 'vitest.legacy.config.js', ...unitRep, ...rel.unit]]);
  if (rel.e2e.length) steps.push([`related E2E (${rel.e2e.length}, ${workers} workers)`, 'npx', ['playwright', 'test', '--config', 'playwright.legacy.config.js', '--trace', 'off', `--workers=${workers}`, ...e2eRep, ...rel.e2e]]);
  if (!rel.unit.length && !rel.e2e.length) console.log('v2:check --changed: no related test file found');
} else if (!e2eOnly) {
  // the <script id="v2-fix"> blocks are generated from legacy/patches/*.js (fails when someone edited the HTML by hand)
  steps.push(['patch block', 'node', ['tools/patches.mjs', '--check']]);
  if (fs.existsSync(root + 'tools/check-locales.mjs')) steps.push(['locale structure', 'node', ['tools/check-locales.mjs']]);
  steps.push(['pack index.html', 'node', ['tools/pack.mjs']]);
  steps.push(['legacy unit + golden', 'npm', ['run', 'test:legacy', ...(unitRep.length ? ['--', ...unitRep] : [])]]);
}
if (!quick && !changed) steps.push([`legacy E2E (${workers} workers)`, 'npm', ['run', 'test:legacy:e2e', '--', `--workers=${workers}`, ...e2eRep]]);

const times = [];
for (const [name, cmd, args] of steps) {
  console.log(`\n=== v2:check: ${name} ===`);
  const t = Date.now();
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit' });
  times.push(`${name} ${((Date.now() - t) / 1000).toFixed(0)} s`);
  if (r.status !== 0) {
    console.error(`\nv2:check FAILED at: ${name}\n(${times.join(' · ')})`);
    process.exit(r.status || 1);
  }
}
console.log(`\nv2:check passed: ${times.join(' · ')}`);
