// FQ30 (flowchart audit 2026-12-14): every action went into the undo history, changed or not: the colour a step already
// had, the shape it already had (which also reset its size), and every arrow-key press (10 presses, 10 undos).
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('unchanged actions take no undo step; the current shape keeps the size; arrow presses merge into one', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => fl.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const id = await engine(page).evaluate(() => activeDesignId);
  const past = () => engine(page).evaluate(id => window.__afFlowHist?.get(id)?.h.past.length ?? 0, id);
  const n3 = () => fl.evaluate(() => window.__flow.doc().nodes.find(n => n.id === 'n3'));
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n3"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.join())).toBe('n3');
  const p0 = await past(), s0 = await n3();
  await fl.locator('.fl-right .fl-swatches [role=radio][aria-checked=true]').first().click();
  await fl.locator('.fl-right [role=radio][title="處理"][aria-checked=true]').click();
  expect(await past()).toBe(p0);
  expect(await n3()).toEqual(s0);                                          // FC2's 180 wide stays
  await fl.evaluate(() => document.getElementById('afImeProxy')?.focus());
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await n3()).x).toBe(s0.x + 50);
  expect(await past()).toBe(p0 + 1);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await n3()).x).toBe(s0.x);
  expect(errors).toEqual([]);
});
