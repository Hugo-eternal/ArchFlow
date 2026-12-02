// AU8 (user decision 2026-12-02): ArchFlow supports windows 1024 px and wider. Narrower, the status bar says
// so, and down to 480 px the app bar keeps 開啟, 匯出 and 儲存 on screen (no horizontal scrolling).
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('AU8: narrow windows keep the file actions and show a hint below 1024 px', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const hint = app.locator('.af2-status .v2f-narrow-hint');
  for (const [w, narrow] of [[1280, false], [1024, false], [1000, true], [768, true], [600, true], [480, true]]) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.waitForTimeout(300);
    if (narrow) await expect(hint, `hint at ${w}`).toBeVisible(); else await expect(hint, `no hint at ${w}`).toBeHidden();
    for (const name of ['開啟', '匯出', '儲存']) await expect(app.getByRole('button', { name, exact: true }), `${name} at ${w}`).toBeInViewport({ ratio: 1 });
    expect(await engine(page).evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll at ${w}`).toBe(true);
  }
  await expect(hint).toHaveText('視窗較窄：建議寬度至少 1024 px');
  expect(errors).toEqual([]);
});
