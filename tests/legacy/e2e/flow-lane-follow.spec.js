// FQ6 (flowchart audit 2026-12-14): with columns on, a step moved into the next column with the arrow keys kept its old
// column in the data: Mermaid listed it in the old column and 整理版面 moved it back. Every edit now gives each step the
// column under its centre, as the end of a drag already did.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

const visual = d => Object.fromEntries(d.nodes.map(n => {
  let a = 0; const c = n.x + n.w / 2;
  for (const l of d.lanes) { if (c >= a && c < a + l.w) return [n.id, l.id]; a += l.w; }
  return [n.id, null];
}));

test('a step moved into the next column with the arrow keys belongs to that column, and 整理版面 keeps it there', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  await fl.getByRole('button', { name: '依負責單位分欄' }).first().click();
  await expect.poll(() => fl.evaluate(() => window.__flow.doc().lanes.length)).toBe(2);
  await page.keyboard.press('Escape');
  let d = await fl.evaluate(() => window.__flow.doc());
  const before = Object.fromEntries(d.nodes.map(n => [n.id, n.lane || null]));
  expect(before).toEqual(visual(d));                                       // splitting gives every step its column
  const n = d.nodes.find(x => x.type === 'decision' && /重試/.test(x.text));
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(id => { const r = document.querySelector(`.fl-node[data-node="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, n.id);
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.join())).toBe(n.id);
  const steps = Math.ceil((d.lanes[0].w - n.x) / 10) + 2;
  for (let i = 0; i < steps; i++) await page.keyboard.press('ArrowRight');
  await expect.poll(() => fl.evaluate(id => window.__flow.doc().nodes.find(x => x.id === id).lane, n.id)).toBe(d.lanes[1].id);
  d = await fl.evaluate(() => window.__flow.doc());
  expect(Object.fromEntries(d.nodes.map(x => [x.id, x.lane || null]))).toEqual({ ...before, [n.id]: d.lanes[1].id });   // only that step
  // Mermaid lists it in the second column
  const mm = await fl.evaluate(() => window.__flow.mermaid());
  let cur = null, where = null;
  const ni = d.nodes.findIndex(x => x.id === n.id);                         // FQ27: Mermaid ids by position (n0…, L0…)
  for (const line of mm.split('\n')) { const m = /subgraph (\w+)/.exec(line); if (m) cur = m[1]; else if (/^\s+end$/.test(line)) cur = null; else if (new RegExp('^\\s+n' + ni + '[\\[\\(\\{>]').test(line)) where = cur; }
  expect(where).toBe('L1');
  await fl.getByRole('button', { name: '整理版面' }).first().click();
  await expect.poll(async () => { const t = await fl.evaluate(() => window.__flow.doc()); return visual(t)[n.id]; }).toBe(d.lanes[1].id);
  expect(errors).toEqual([]);
});
