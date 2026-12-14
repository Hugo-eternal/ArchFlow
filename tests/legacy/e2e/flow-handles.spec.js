// FQ10 (flowchart audit 2026-12-14): the 「＋」 handles shown on a pointed-at decision lay over its Y and N labels: a click
// on Y added a step (and a third exit) instead of selecting the link. A side with a labelled exit has no 「＋」 now.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('pointing at a decision shows no 「＋」 over its Y and N exits; a click on Y selects that link', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const fl = page.frame({ name: 'af2-flow-frame' });
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const centre = sel => fl.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const n7 = await centre('.fl-node[data-node="n7"]');
  await page.mouse.move(box.x + n7.x, box.y + n7.y);
  await expect.poll(() => fl.evaluate(() => [...document.querySelectorAll('.fl-handle[data-node="n7"]')].map(h => h.dataset.side).sort().join())).toBe('l,t');
  const count = await fl.evaluate(() => window.__flow.doc().nodes.length);
  const yEdge = await fl.evaluate(() => window.__flow.doc().edges.find(e => e.from === 'n7' && e.label === 'Y').id);
  const y = await fl.evaluate(id => { const t = [...document.querySelectorAll(`[data-edge="${id}"] text`)].find(t => t.textContent === 'Y').getBoundingClientRect(); return { x: t.left + t.width / 2, y: t.top + t.height / 2 }; }, yEdge);
  await page.mouse.move(box.x + y.x, box.y + y.y);
  await page.mouse.click(box.x + y.x, box.y + y.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().edge)).toBe(yEdge);
  expect(await fl.evaluate(() => window.__flow.doc().nodes.length)).toBe(count);
  // an unlabelled exit keeps its 「＋」 (the usual next step)
  const n3 = await centre('.fl-node[data-node="n3"]');
  await page.mouse.move(box.x + n3.x, box.y + n3.y);
  await expect.poll(() => fl.evaluate(() => document.querySelectorAll('.fl-handle[data-node="n3"]').length)).toBe(4);
  expect(errors).toEqual([]);
});
