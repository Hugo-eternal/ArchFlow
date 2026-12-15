// OPT6: 760–1023 px split-screen overlay inspector drawer ergonomics.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('split-screen (768–1023 px) uses a collapsible overlay inspector drawer without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'Split Demo', start: '範本' });
  const f = engine(page);

  // Resize into half-screen split width (840 px, typical beside a PDF datasheet)
  await page.setViewportSize({ width: 840, height: 800 });
  await settle(page);
  expect(await f.evaluate(() => document.body.classList.contains('v2f-split-screen'))).toBe(true);
  expect(await f.evaluate(() => document.querySelector('aside')?.classList.contains('inspector-collapsed'))).toBe(true);
  expect(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  // Toggle overlay inspector drawer open via status bar button
  const drawerBtn = app.locator('.af2-status .v2f-split-insp');
  await expect(drawerBtn).toBeVisible();
  await drawerBtn.click();
  expect(await f.evaluate(() => {
    const a = document.querySelector('aside');
    return { collapsed: a.classList.contains('inspector-collapsed'), pos: getComputedStyle(a).position };
  })).toEqual({ collapsed: false, pos: 'fixed' });
  expect(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  // Toggle closed again
  await drawerBtn.click();
  expect(await f.evaluate(() => document.querySelector('aside')?.classList.contains('inspector-collapsed'))).toBe(true);
  expect(errors).toEqual([]);
});
