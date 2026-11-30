// module: shell — v2-fix U1 (UI review): 格線與對齊 opens a popover under its toolbar button instead of a
// ribbon row that pushed the canvas down; the disabled 水平對齊／垂直對齊 row is gone (alignment lives in the
// multi-select panel); Esc and a click outside close it.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('grid and align popover', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  const top = () => f.evaluate(() => Math.round(document.getElementById('view').getBoundingClientRect().top));
  const open = () => f.evaluate(() => !document.getElementById('rfAlignGridPanel').hidden);
  const before = await top();
  const btn = app.getByRole('button', { name: /格線與對齊/ }).first();
  await btn.click();
  expect(await open()).toBe(true);
  expect(await top()).toBe(before);
  await expect(app.locator('#ggShow')).toBeVisible();
  await expect(app.locator('#uxHorizontal')).toBeHidden();
  const [pb, bb] = [await app.locator('#rfPanels').boundingBox(), await btn.boundingBox()];
  expect(Math.abs(pb.y - (bb.y + bb.height)) < 12).toBe(true);
  await page.keyboard.press('Escape');
  expect(await open()).toBe(false);
  await btn.click();
  await app.locator('#ggShow').uncheck();
  expect(await open()).toBe(true);
  await page.mouse.click(700, 700);
  expect(await open()).toBe(false);
  expect(errors).toEqual([]);
});
