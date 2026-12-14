// FQ19 (flowchart audit 2026-12-14, as PQ3): a render error in the flowchart editor left it blank for good (undo,
// switching designs, a new flowchart: all blank, no word). It now says so and reloads with the last change.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('a render error reloads the flowchart editor with the last change', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-flow-frame' })?.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const fl = () => page.frame({ name: 'af2-flow-frame' });
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const c = await fl().evaluate(() => { const r = document.querySelector('.fl-node[data-node="n3"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + c.x, box.y + c.y);
  await expect.poll(() => fl().evaluate(() => window.afFlowIme.state().focused)).toBe(true);
  // the next render throws once (as a bug in the editor would)
  await fl().evaluate(() => { const s = String.prototype.split; String.prototype.split = function () { throw new Error('boom'); }; setTimeout(() => { String.prototype.split = s; }, 300); });
  await page.keyboard.press('ArrowRight');
  await expect(app.getByText('流程圖編輯器發生錯誤，已用最後一次的內容重新載入。').first()).toBeVisible();
  await expect.poll(() => fl()?.evaluate(() => document.querySelectorAll('.fl-node').length).catch(() => 0)).toBe(16);   // was 0 for good
  expect(errors).toEqual([]);
});
