// TB12 golden data: runs the original LCD Interface Bandwidth Calculator V1.2 (vendor/toolbox/lcd-bandwidth-v1.2.html)
// on the cases below and saves its JSON export (inputs, results, IC comparison) and error messages to golden.json.
// Run: node tests/legacy/fixtures/lcd-bandwidth/make.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../..');
const D = { x: 2560, y: 1440, fps: 60, blank: 10, depth: 8, ports: 2, ics: 2, topology: 'p2p', interface: 'LVDS', lanes: 4, encoding: '8b10b', link: 5.4 };
const C = o => ({ ...D, ...o });
export const CASES = [
  C({}),
  C({ topology: 'multidrop' }),
  C({ topology: 'multidrop', ics: 5, ports: 1 }),
  C({ x: 1920, y: 1080, fps: 60, blank: 12.5, depth: 6, lanes: 3, ics: 1, ports: 1 }),
  C({ x: 1920, y: 720, fps: 120, depth: 10, lanes: 4, ics: 3 }),
  C({ x: 3840, y: 2160, fps: 144, blank: 8, depth: 12, lanes: 8, ics: 4 }),
  C({ x: 800, y: 480, fps: 59.94, blank: 0, depth: 6, lanes: 2, ics: 1, ports: 1 }),
  C({ interface: 'eDP', lanes: 4 }),
  C({ interface: 'eDP', lanes: 2, ics: 1, ports: 1, link: 2.7 }),
  C({ interface: 'eDP', x: 3840, y: 2400, fps: 120, depth: 10, lanes: 4, ics: 1, ports: 1, link: 8.1 }),
  C({ interface: 'eDP', x: 3840, y: 2400, fps: 120, depth: 10, lanes: 4, ics: 1, ports: 2, encoding: '128b132b', link: 13.5 }),
  C({ interface: 'eDP', x: 2880, y: 1800, fps: 90, depth: 8, lanes: 1, ics: 2, ports: 1, encoding: '128b132b', link: 20 }),
  C({ interface: 'eDP', lanes: 1, link: 1.62, ics: 1, ports: 1, depth: 6 }),
  C({ interface: 'eDP', lanes: 3 }),
  C({ interface: 'eDP', link: 10 }),
  C({ x: 0 }),
  C({ x: 1920.5 }),
  C({ blank: 600 }),
  C({ ics: 33 }),
  C({ fps: 0 }),
];

const browser = await chromium.launch();
const url = pathToFileURL(path.join(root, 'vendor/toolbox/lcd-bandwidth-v1.2.html')).href;
const out = [];
for (const c of CASES) {
  // a fresh page per case: Chromium stops repeated downloads from one page after about ten
  const ctx = await browser.newContext(), page = await ctx.newPage();
  await page.goto(url);
  await page.evaluate(c => { for (const [k, v] of Object.entries(c)) document.getElementById(k).value = String(v); document.getElementById('run').click(); }, c);
  const err = await page.evaluate(() => document.getElementById('status').classList.contains('warn') && !document.getElementById('metrics').innerHTML ? document.getElementById('status').textContent : null);
  if (err) { out.push({ inputs: c, error: err }); await ctx.close(); continue; }
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#json')]);
  const o = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  delete o.date;
  out.push({ inputs: c, ...o, detail: await page.evaluate(() => [...document.querySelectorAll('#detail tr')].map(tr => tr.children[1].textContent)) });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(here, 'golden.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`golden.json: ${out.length} cases (${out.filter(x => x.error).length} errors)`);
