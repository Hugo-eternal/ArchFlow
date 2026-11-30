// module: shell — v2-fix U2 (UI review): the first-run tips card covered the bottom-left of the canvas for the
// whole session. The first pointer down on the canvas collapses it to a small 操作提示 pill; the pill opens it
// again; × still hides it for good.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('tips card collapses to a pill after the canvas is used', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const card = app.locator('.af2-tips'), pill = app.locator('.v2f-tips-pill');
  await expect(card).toBeVisible();
  await expect(pill).toBeHidden();
  const big = await card.boundingBox();
  const b = await app.locator('.block').first().boundingBox();
  await page.mouse.click(b.x + 40, b.y + 20);
  await expect(pill).toBeVisible();
  await expect(app.locator('.af2-tips-head')).toBeHidden();
  const small = await card.boundingBox();
  expect(small.width * small.height).toBeLessThan(big.width * big.height / 8);
  await pill.click();
  await expect(app.locator('.af2-tips-head')).toBeVisible();
  await app.locator('.af2-tips-head button').click();
  await expect(card).toHaveCount(0);
  expect(await page.frame({ name: 'app' }).evaluate(() => localStorage.getItem('archflow-v2-tips-seen'))).toBe('1');
  expect(errors).toEqual([]);
});
