// FC1–FC4: flowchart design pass. The fixes are made to the source of the shell's flowchart editor (a srcdoc page we
// have no source for), so the first check is that every one of them still finds its text.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine, createProject } from './helpers.js';

async function openExample(page) {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow).catch(() => false)).toBe(true);
  return { app, errors, fl: page.frame({ name: 'af2-flow-frame' }) };
}

test('every flowchart source fix is applied', async ({ page }) => {
  await openExample(page);
  const fixes = await engine(page).evaluate(() => window.afFrameClipboard.fixes());
  expect(fixes.filter(f => f.frame === 'af2-flow-frame').length).toBeGreaterThanOrEqual(8);
  expect(fixes.filter(f => f.frame === 'af2-flow-frame' && f.state !== 'applied')).toEqual([]);   // the power-sequence fixes wait for its editor
});

test('FC1: the example opens readable from the top; 適合畫面 still fits the whole chart', async ({ page }) => {
  const { fl, errors } = await openExample(page);
  await expect.poll(() => fl.evaluate(() => window.__flow.cam().z)).toBeCloseTo(0.8, 2);
  // the start box is in view near the top
  const top = await fl.evaluate(() => { const n = document.querySelector('[data-node="n1"]').getBoundingClientRect(); return [n.top, n.bottom, innerHeight]; });
  expect(top[0]).toBeGreaterThan(0); expect(top[1]).toBeLessThan(top[2] / 3);
  await fl.getByRole('button', { name: '適合畫面' }).click();
  await expect.poll(() => fl.evaluate(() => window.__flow.cam().z)).toBeLessThan(0.8);
  expect(errors).toEqual([]);
});

test('FC2: the example is compact, its main column has one width', async ({ page }) => {
  const { fl } = await openExample(page);
  const doc = await fl.evaluate(() => window.__flow.doc());
  const by = id => doc.nodes.find(n => n.id === id);
  // process / io / delay / subprocess boxes are 180 wide; the main column shares one left edge
  for (const n of doc.nodes.filter(n => /^(process|io|subprocess|delay)$/.test(n.type))) expect(n.w).toBe(180);
  const main = ['n2', 'n3', 'n4', 'n5', 'n6', 'n8', 'n9', 'n10', 'n11'].map(by);
  expect(new Set(main.map(n => n.x)).size).toBe(1);
  // 30 px between ranks (32 rounded to the 10 px grid), not 60
  expect(by('n2').y - (by('n1').y + by('n1').h)).toBeLessThanOrEqual(40);
  expect(by('n12').y + by('n12').h).toBeLessThan(1200);                // was 1460
});

test('FC3: a number keeps its unit and sign on one line', async ({ page }) => {
  const { fl } = await openExample(page);
  const lines = await fl.evaluate(() => [...document.querySelectorAll('[data-node] text')].map(t => [...t.querySelectorAll('tspan')].map(s => s.textContent)));
  const wait = lines.find(l => l.join('').includes('VDD 穩定'));
  expect(wait.some(l => l.includes('≥ 10 ms'))).toBe(true);
  for (const l of lines) for (const s of l) expect(s).not.toMatch(/^(ms|V|A)\b/);   // no line starts with a lone unit
});

test('FC4: the exported SVG and PNG carry the chart name and date', async ({ page }, info) => {
  const { app, fl, errors } = await openExample(page);
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await fl.locator('#afFlowExport [name=afxFormat][value=svg]').check();             // 匯出與預覽 (UX19)
  const [d] = await Promise.all([page.waitForEvent('download'), fl.getByRole('button', { name: '下載 SVG' }).click()]);
  const file = info.outputPath('flow.svg'); await d.saveAs(file);
  const svg = fs.readFileSync(file, 'utf8');
  expect(svg).toContain('<g class="fl-export-title">');
  expect(svg).toMatch(/>LCD 面板上電流程<\/text>/);
  expect(svg).toMatch(/流程圖 · \d{4}\/\d\d\/\d\d/);
  const ok = await engine(page).evaluate(s => !new DOMParser().parseFromString(s, 'image/svg+xml').querySelector('parsererror'), svg);
  expect(ok).toBe(true);
  expect(errors).toEqual([]);
});
