// TB13 golden data: runs the original TDDI Touch Design Evaluator V1.2 (vendor/toolbox/tddi-touch-v1.2.html) on the
// cases below and saves its JSON export (inputs, PPI, source capacity, recommended matrix, alternatives), its diagonal
// and its error messages to golden.json. "pick" clicks that alternative first (the original keeps it).
// Run: node tests/legacy/fixtures/tddi-touch/make.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../..');
const D = { w: 376.32, h: 211.68, px: 2560, py: 1440, rgb: 3, dics: 2, source: 1920, smux: 3, tics: 2, touch: 1440, tmux: 1, mode: 'balanced' };
const C = (o, pick) => ({ inputs: { ...D, ...o }, pick });
const CASES = [
  C({}),
  C({ mode: 'square' }),
  C({ mode: 'density' }),
  C({ tmux: 2 }),
  C({ tics: 1, touch: 2400, mode: 'square' }),
  C({ w: 293.76, h: 110.16, px: 1920, py: 720, dics: 1, source: 1920, smux: 3, tics: 1, touch: 720 }),
  C({ w: 154.21, h: 85.92, px: 1280, py: 720, rgb: 4, dics: 1, source: 1280, smux: 4, tics: 1, touch: 600, mode: 'density' }),
  C({ w: 600, h: 120, px: 3840, py: 768, dics: 3, source: 1920, smux: 2, tics: 3, touch: 1000 }),
  C({ rgb: 1, dics: 4, source: 640, smux: 1, tics: 9, touch: 300, mode: 'square' }),
  C({ smux: 1 }),
  C({}, 3),
  C({ mode: 'density', tmux: 2 }, 5),
  C({ w: 0 }),
  C({ px: 2560.5 }),
  C({ tics: 33 }),
  C({ touch: 0 }),
];

const browser = await chromium.launch();
const url = pathToFileURL(path.join(root, 'vendor/toolbox/tddi-touch-v1.2.html')).href;
const out = [];
for (const c of CASES) {
  // a fresh page per case: Chromium stops repeated downloads from one page after about ten
  const ctx = await browser.newContext(), page = await ctx.newPage();
  await page.goto(url);
  await page.evaluate(i => { for (const [k, v] of Object.entries(i)) document.getElementById(k).value = String(v); document.getElementById('calc').click(); }, c.inputs);
  if (c.pick != null) await page.locator('#options .choose').nth(c.pick).click();
  const status = await page.textContent('#status');
  if (status.startsWith('Input / calculation error: ')) { out.push({ inputs: c.inputs, error: status.slice('Input / calculation error: '.length) }); await ctx.close(); continue; }
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#json')]);
  const o = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  delete o.created;
  const diag = await page.evaluate(() => document.querySelector('#metrics .metric strong').textContent);
  out.push({ inputs: c.inputs, pick: c.pick, ...o, diagText: diag });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(here, 'golden.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`golden.json: ${out.length} cases (${out.filter(x => x.error).length} errors)`);
