// One-shot V2 verification (v2-fix): patch block up to date, locale structure check, pack, legacy unit/golden, legacy E2E.
// Usage: npm run v2:check                  (all steps)
//        npm run v2:check -- --quick       (skip E2E)
//        npm run v2:check -- --e2e-only    (only the E2E step, e.g. after a run that already passed unit + golden)
// E2E runs on several workers (each test has its own browser context, so tests are independent);
// set V2_E2E_WORKERS=1 to run them one by one when a timing problem has to be ruled out.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';

const root = new URL('..', import.meta.url).pathname;
const quick = process.argv.includes('--quick');
const e2eOnly = process.argv.includes('--e2e-only');
const workers = process.env.V2_E2E_WORKERS || String(Math.max(1, Math.min(3, os.cpus().length - 1)));

const steps = [];
if (!e2eOnly) {
  // the <script id="v2-fix"> blocks are generated from legacy/patches/*.js (fails when someone edited the HTML by hand)
  steps.push(['patch block', 'node', ['tools/patches.mjs', '--check']]);
  if (fs.existsSync(root + 'tools/check-locales.mjs')) steps.push(['locale structure', 'node', ['tools/check-locales.mjs']]);
  steps.push(['pack index.html', 'node', ['tools/pack.mjs']]);
  steps.push(['legacy unit + golden', 'npm', ['run', 'test:legacy']]);
}
if (!quick) steps.push([`legacy E2E (${workers} workers)`, 'npm', ['run', 'test:legacy:e2e', '--', `--workers=${workers}`]]);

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
