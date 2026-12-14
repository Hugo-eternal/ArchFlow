// FQ29 (flowchart audit 2026-12-14): Ctrl+C in the flowchart kept the shapes in the editor only and Ctrl+V pasted them
// whatever the system clipboard held: after copying text elsewhere, Ctrl+V added the shapes copied earlier.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('Ctrl+V pastes the copied shapes only while they are what the clipboard holds', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => fl.evaluate(() => !!window.__flow && !!window.af2Copy).catch(() => false)).toBe(true);
  const count = () => fl.evaluate(() => window.__flow.doc().nodes.length);
  const n = await count();
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n3"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().nodes.join())).toBe('n3');
  await page.keyboard.press('Control+c');
  // the step text is on the system clipboard now
  await expect.poll(() => fl.evaluate(() => navigator.clipboard.readText())).toBe(await fl.evaluate(() => window.__flow.doc().nodes.find(x => x.id === 'n3').text));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+v');
  await expect.poll(count).toBe(n + 1);                                      // the shapes copied here
  // text copied elsewhere: no shapes, a notice instead
  await fl.evaluate(() => navigator.clipboard.writeText('讀取 ID\n比對預期值\n結束'));
  await page.keyboard.press('Escape');
  await fl.evaluate(() => document.body.focus());
  await page.keyboard.press('Control+v');
  await expect(app.locator('.af2-toast').filter({ hasText: '剪貼簿裡是別處複製的文字' })).toBeVisible();
  expect(await count()).toBe(n + 1);
  expect(errors).toEqual([]);
});
