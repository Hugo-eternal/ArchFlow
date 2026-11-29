// module: designs:function — v2-fix AD4: new blocks are named 方塊 1, 方塊 2, …; after the toolbar button
// the name field is ready for typing; adding with the A key keeps the keyboard on the canvas.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('new block names and typing the name right away', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  await app.getByRole('button', { name: '新增方塊' }).first().click();
  await expect.poll(() => f.evaluate(() => [document.activeElement?.tagName, document.activeElement?.value, document.activeElement?.selectionStart, document.activeElement?.selectionEnd])).toEqual(['INPUT', '方塊 1', 0, 4]);
  await page.keyboard.type('MCU');
  await page.keyboard.press('Enter');
  await expect.poll(() => f.evaluate(() => model.nodes.map(n => n.partNumber))).toEqual(['MCU']);
  // the A shortcut: two more blocks, the focus stays off the name field
  await f.evaluate(() => { document.activeElement?.blur?.(); select(null); });
  await page.keyboard.press('a'); await page.keyboard.press('a');
  await expect.poll(() => f.evaluate(() => model.nodes.map(n => n.partNumber))).toEqual(['MCU', '方塊 1', '方塊 2']);
  expect(await f.evaluate(() => document.activeElement?.tagName)).not.toBe('INPUT');
  expect(errors).toEqual([]);
});
