// TB15 golden data: runs the original PCB Trace Width Review V5 (vendor/toolbox/pcb-trace-review-v5.html) on the cases
// below and saves its JSON export (inputs, power rails, signals) or the field its error names to golden.json.
// A case: crit = design criteria changed from the defaults; rails = [name, current, unit, design W?, space?] (W / space
// typed into the result table, as in the original); signals = [name, type, width, space, current mA, target Ω].
// Run: node tests/legacy/fixtures/pcb-trace-review/make.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../..');
const SIG = [['LVDS', 'Differential', 0.15, 0.15, 0, 100], ['RESET', 'TTL', 0.15, 0.15, 0, 100]];
const CASES = [
  {},
  { crit: { loc: 'internal' } },
  { crit: { cu: '2', rise: 20, ambient: 85 } },
  { crit: { cu: '0.5', margin: 0, round: 0.01, length: 120 } },
  { crit: { cu: '0.333333', loc: 'internal', rise: 5, space: 0.2 } },
  { rails: [['V12', 2, 'A', 0.8], ['VLED', 1.5, 'A', null, 0.1], ['VSP', 200, 'mA', 0.05], ['VGH', 0, 'mA']] },
  { rails: [['BIG', 6, 'A'], ['TINY', 1, 'mA']], crit: { margin: 50, round: 0.1 } },
  { signals: [['LVDS0', 'Differential', 0.1, 0.12, 0, 100], ['LVDS1', 'Differential', 0.2, 0.3, 0, 90], ['MIPI', 'Differential', 0.12, 0.1, 5, 100], ['GPIO', 'GPIO', 0.1, 0.1, 50, 100], ['SE', 'Single End', 0.2, 0.2, 0, 50]] },
  { crit: { h: 0.1, er: 3.8 }, signals: [['D0', 'Differential', 0.1, 0.1, 0, 100], ['D1', 'Differential', 1.5, 0.1, 0, 100], ['D2', 'Differential', 0.1, 1.5, 0, 100]] },
  { crit: { h: 0.3, er: 4.5, tol: 5 }, signals: SIG },
  { crit: { signalW: 0.2, signalS: 0.2 }, signals: SIG },
  { crit: { rise: 0 } },
  { crit: { ambient: 200 } },
  { crit: { h: 0.01 } },
  { rails: [['V12', 20000, 'mA']] },
  { rails: [['', 1, 'A']] },
  { signals: [['X', 'TTL', 0.01, 0.15, 0, 100]] },
  { signals: [['X', 'Differential', 0.1, 0.1, 0, 300]] },
];

const browser = await chromium.launch();
const url = pathToFileURL(path.join(root, 'vendor/toolbox/pcb-trace-review-v5.html')).href;
const out = [];
for (const c of CASES) {
  const ctx = await browser.newContext(), page = await ctx.newPage();
  await page.goto(url);
  const res = await page.evaluate(c => {
    const $ = id => document.getElementById(id);
    const set = (id, v, ev = 'input') => { $(id).value = String(v); $(id).dispatchEvent(new Event(ev, { bubbles: true })); };
    for (const [k, v] of Object.entries(c.crit || {})) set(k, v, 'change');
    if (c.rails) {
      $('rails').innerHTML = '';
      for (const [name, cur, unit] of c.rails) { $('addRail').click(); const id = $('rails').lastElementChild.dataset.id; set('rn' + id, name); set('ri' + id, cur); set('ru' + id, unit); }
    }
    if (c.signals) {
      $('signals').innerHTML = '';
      for (const [name, type, w, s, mA, z] of c.signals) { $('addSig').click(); const id = $('signals').lastElementChild.dataset.id; set('sn' + id, name); set('st' + id, type); set('sw' + id, w); set('ss' + id, s); set('si' + id, mA); set('sz' + id, z); }
    }
    $('calc').click();
    (c.rails || []).forEach(([, , , w, s], i) => {
      const id = $('rails').children[i].dataset.id;
      for (const [cls, v] of [['editW', w], ['editS', s]]) if (v != null) { const el = document.querySelector(`#power .${cls}[data-id="${id}"]`); if (el) { el.value = String(v); el.dispatchEvent(new Event('change', { bubbles: true })); } }
    });
    const st = $('status').textContent;
    if (!st) return null;
    const id = /^Error: (\S+)/.exec(st)?.[1] || '';
    const m = /^([a-z]+?)(\d+)$/.exec(id), pos = (box, n) => [...$(box).children].findIndex(d => d.dataset.id === n);
    const KEY = { rn: 'name', ri: 'current', sn: 'name', sw: 'w', ss: 'space', si: 'mA', sz: 'target' };
    if (m && ['rn', 'ri'].includes(m[1])) return { error: st, rail: pos('rails', m[2]), key: KEY[m[1]] };
    if (m && KEY[m[1]]) return { error: st, signal: pos('signals', m[2]), key: KEY[m[1]] };
    return { error: st, crit: id };
  }, c);
  if (res) { out.push({ case: c, ...res }); await ctx.close(); continue; }
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#json')]);
  const o = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  delete o.generated;
  out.push({ case: c, ...o });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(here, 'golden.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`golden.json: ${out.length} cases (${out.filter(x => x.error).length} errors)`);
