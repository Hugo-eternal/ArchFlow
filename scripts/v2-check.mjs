// One-shot V2 verification (v2-fix): patch block up to date, locale structure check, pack, legacy unit/golden, legacy E2E.
// Usage: npm run v2:check                  (all steps)
//        npm run v2:check -- --quick       (skip E2E)
//        npm run v2:check -- --e2e-only    (only the E2E step, e.g. after a run that already passed unit + golden)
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
const workers = process.env.V2_E2E_WORKERS || String(Math.max(1, Math.min(4, os.cpus().length)));

// --changed: tests related to the files changed since HEAD (staged, unstaged and new)
function relatedTests() {
  const git = args => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
  const files = [...new Set([...git(['diff', '--name-only', 'HEAD']), ...git(['ls-files', '--others', '--exclude-standard'])])];
  const keys = new Set(), direct = new Set(), notes = [];
  for (const f of files) {
    if (/^tests\/legacy\/(unit|golden)\/.*\.test\.js$|^tests\/legacy\/e2e\/.*\.spec\.js$/.test(f)) { direct.add(f); continue; }
    const base = f.split('/').pop().replace(/\.[^.]+$/, '');
    if (f.startsWith('legacy/patches/')) {
      keys.add(base);
      const id = /@patch\s+(\S+)/.exec(fs.existsSync(root + f) ? fs.readFileSync(root + f, 'utf8') : '')?.[1];
      if (id && id.length >= 3) keys.add(id);
    } else if (f.startsWith('legacy/tools/')) keys.add(base);
    else if (/^legacy\/app\./.test(f)) notes.push('engine (legacy/app.*.html) changed: add the related tests by hand or run the full check');
  }
  const out = { unit: new Set(), e2e: new Set() };
  for (const [dir, kind] of [['tests/legacy/unit', 'unit'], ['tests/legacy/golden', 'unit'], ['tests/legacy/e2e', 'e2e']]) {
    for (const name of fs.readdirSync(root + dir)) {
      const f = `${dir}/${name}`;
      if (!/\.(test|spec)\.js$/.test(name)) continue;
      const text = fs.readFileSync(root + f, 'utf8');
      if (direct.has(f) || [...keys].some(k => text.includes(k))) out[kind].add(f);
    }
  }
  for (const n of new Set(notes)) console.log('v2:check --changed: ' + n);
  console.log(`v2:check --changed: ${files.length} changed file(s); keys ${[...keys].join(', ') || '—'}`);
  return { unit: [...out.unit], e2e: [...out.e2e] };
}

const steps = [];
if (changed) {
  steps.push(['patch block', 'node', ['tools/patches.mjs', '--check']]);
  if (fs.existsSync(root + 'tools/check-locales.mjs')) steps.push(['locale structure', 'node', ['tools/check-locales.mjs']]);
  steps.push(['pack index.html', 'node', ['tools/pack.mjs']]);
  const rel = relatedTests();
  if (rel.unit.length) steps.push([`related unit/golden (${rel.unit.length})`, 'npx', ['vitest', 'run', '--config', 'vitest.legacy.config.js', ...rel.unit]]);
  if (rel.e2e.length) steps.push([`related E2E (${rel.e2e.length}, ${workers} workers)`, 'npx', ['playwright', 'test', '--config', 'playwright.legacy.config.js', '--trace', 'off', `--workers=${workers}`, ...rel.e2e]]);
  if (!rel.unit.length && !rel.e2e.length) console.log('v2:check --changed: no related test file found');
} else if (!e2eOnly) {
  // the <script id="v2-fix"> blocks are generated from legacy/patches/*.js (fails when someone edited the HTML by hand)
  steps.push(['patch block', 'node', ['tools/patches.mjs', '--check']]);
  if (fs.existsSync(root + 'tools/check-locales.mjs')) steps.push(['locale structure', 'node', ['tools/check-locales.mjs']]);
  steps.push(['pack index.html', 'node', ['tools/pack.mjs']]);
  steps.push(['legacy unit + golden', 'npm', ['run', 'test:legacy']]);
}
if (!quick && !changed) steps.push([`legacy E2E (${workers} workers)`, 'npm', ['run', 'test:legacy:e2e', '--', `--workers=${workers}`]]);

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
