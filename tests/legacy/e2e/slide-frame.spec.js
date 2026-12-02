// module: export — v2-fix SF1: with nothing selected the panel has 「投影片框」. Turning it on draws the slide frame on
// the canvas, zooms so the whole frame is visible, and the export dialog picks the "Slide frame" page.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('slide frame: panel switch, frame in view, export page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await app.getByRole('button', { name: '知道了' }).click().catch(() => {});
  const on = app.getByRole('checkbox', { name: '在畫布顯示投影片框' });
  await expect(on).not.toBeChecked();
  await on.click();
  const frame = app.locator('#v2fSlide');
  await expect(frame).toBeVisible();
  await expect(frame).toContainText('16:9');
  await expect(frame).toContainText('pt');
  // the whole frame and its label are inside the canvas
  const inView = await engine(page).evaluate(() => { const v = document.getElementById('view').getBoundingClientRect(), f = document.getElementById('v2fSlide').getBoundingClientRect(), t = document.querySelector('#v2fSlide .v2f-slide-tag').getBoundingClientRect();
    return f.left >= v.left && f.right <= v.right && t.top >= v.top && f.bottom <= v.bottom; });
  expect(inView).toBe(true);
  // clicks go through the frame to the canvas / blocks
  expect(await engine(page).evaluate(() => getComputedStyle(document.getElementById('v2fSlide')).pointerEvents)).toBe('none');
  await app.getByRole('combobox', { name: '投影片比例' }).selectOption('4:3');
  await expect(frame).toContainText('4:3');
  await engine(page).evaluate(() => document.getElementById('exportBtn').click());
  await expect(app.locator('#exportPage')).toHaveValue('2560x1920');
  await expect(app.locator('#exportPage option:checked')).toContainText('投影片框');
  expect(errors).toEqual([]);
});
