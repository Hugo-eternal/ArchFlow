// module: shell — AQ19: after Delete the shell shows 「已刪除 1 個方塊［復原］」. Ctrl+Z undid the deletion but the notice
// stayed, and its 「復原」 then undid the step before (here: a move). Undo / redo now close notices that offer 「復原」.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('Ctrl+Z after a delete closes the 「已刪除…［復原］」 notice', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  const x0 = await f.evaluate(() => { model.nodes[0].x += 40; render(); commit(); return model.nodes[0].x; });
  const id = await f.evaluate(() => model.nodes[1].id);
  await app.locator('#' + id + ' .head').click();
  await expect.poll(() => f.evaluate(() => selection?.type)).toBe('node');
  const n = await f.evaluate(() => model.nodes.length);
  await page.keyboard.press('Delete');
  const toast = app.locator('.af2-toast', { has: app.locator('.af2-toast-action') });
  await expect(toast).toBeVisible();
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(n - 1);
  await page.keyboard.press('Control+z');
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(n);
  await expect(toast).toHaveCount(0);
  await settle(page);
  expect(await f.evaluate(() => model.nodes[0].x)).toBe(x0);   // the move before the delete is still there
  expect(errors).toEqual([]);
});

test('the notice\'s own 「復原」 still undoes the delete once', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  const x0 = await f.evaluate(() => { model.nodes[0].x += 40; render(); commit(); return model.nodes[0].x; });
  const id = await f.evaluate(() => model.nodes[1].id);
  await app.locator('#' + id + ' .head').click();
  await expect.poll(() => f.evaluate(() => selection?.type)).toBe('node');
  const n = await f.evaluate(() => model.nodes.length);
  await page.keyboard.press('Delete');
  const action = app.locator('.af2-toast .af2-toast-action');
  await expect(action).toBeVisible();
  await action.click();
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(n);
  await expect(action).toHaveCount(0);
  expect(await f.evaluate(() => model.nodes[0].x)).toBe(x0);
  expect(errors).toEqual([]);
});
