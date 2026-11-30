// module: shell — v2-fix U14 (UI review): making the window narrower (or opening a side panel) left the camera
// where it was, so the diagram slid under the properties panel. The point in the middle of the canvas now stays
// in the middle when the canvas changes size.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('the view centre stays put when the canvas is resized', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  const centre = () => f.evaluate(() => ({ x: Math.round((view.clientWidth / 2 - camera.x) / camera.z), y: Math.round((view.clientHeight / 2 - camera.y) / camera.z) }));
  const inView = () => f.evaluate(() => { const v = view.getBoundingClientRect(); return [...document.querySelectorAll('#blocks .block')].every(b => { const r = b.getBoundingClientRect(); return r.left >= v.left - 1 && r.right <= v.right + 1 && r.top >= v.top - 1 && r.bottom <= v.bottom + 1; }); });
  // a small diagram: its centre stays in the middle
  await app.getByRole('button', { name: '適合畫面' }).first().click();
  await f.evaluate(() => { camera.z *= 0.6; applyCamera(); });
  const c0 = await centre();
  await page.setViewportSize({ width: 1280, height: 720 }); await page.waitForTimeout(300);
  const c1 = await centre();
  expect(Math.abs(c1.x - c0.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(c1.y - c0.y)).toBeLessThanOrEqual(1);
  // a fitted diagram that no longer fits is fitted again
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(300);
  await app.getByRole('button', { name: '適合畫面' }).first().click();
  await page.setViewportSize({ width: 1280, height: 720 }); await page.waitForTimeout(300);
  expect(await inView()).toBe(true);
  expect(errors).toEqual([]);
});
