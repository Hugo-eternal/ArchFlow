// OPT6: Engineering Dark Mode (follows prefers-color-scheme + manual toggle + independent Paper Light / Blueprint Dark
// canvas surface) and 760–1023 px split-screen overlay inspector drawer ergonomics.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('Engineering Dark Mode follows prefers-color-scheme, toggles Paper vs Blueprint canvas, and leaves SVG export clean', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  const { app, errors } = await openIndex(page);
  const f = engine(page);

  // Follows system dark mode automatically with Paper Light canvas by default
  expect(await f.evaluate(() => [document.documentElement.dataset.afTheme, document.documentElement.dataset.afCanvas])).toEqual(['dark', 'paper']);

  // Start screen theme toggle switches back to light and dark
  const startBtn = app.locator('.af2-start-top .v2f-theme-start-btn');
  await expect(startBtn).toBeVisible();
  await startBtn.click();
  expect(await f.evaluate(() => document.documentElement.dataset.afTheme)).toBe('light');
  await startBtn.click();
  expect(await f.evaluate(() => document.documentElement.dataset.afTheme)).toBe('dark');

  // Inside editor: status bar has theme + canvas surface toggles
  await createProject(page, app, { name: 'Dark Demo', start: '範本' });
  const themeBtn = app.locator('.af2-status .v2f-theme-btn');
  const canvasBtn = app.locator('.af2-status .v2f-canvas-btn');
  await expect(themeBtn).toBeVisible();
  await expect(canvasBtn).toBeVisible();
  await expect(canvasBtn).toContainText('簡報白底');

  // Paper Light keeps #view bright while UI chrome is dark
  const paperColors = await f.evaluate(() => ({
    bar: getComputedStyle(document.querySelector('.af2-status')).backgroundColor,
    view: getComputedStyle(document.getElementById('view')).backgroundColor
  }));
  expect(paperColors.bar).not.toBe(paperColors.view);
  expect(paperColors.view).toBe('rgb(246, 248, 250)');

  // Toggle to Blueprint Dark canvas
  await canvasBtn.click();
  await expect(canvasBtn).toContainText('藍圖深底');
  expect(await f.evaluate(() => document.documentElement.dataset.afCanvas)).toBe('blueprint');
  const bpBg = await f.evaluate(() => getComputedStyle(document.getElementById('view')).backgroundColor);
  expect(bpBg).toBe('rgb(12, 22, 36)');

  // Exported SVG stays unaffected (no CSS invert filter baked into exported SVG)
  const svgSrc = await f.evaluate(() => exportSvgDocument(false).source);
  expect(svgSrc.startsWith('<svg')).toBe(true);
  expect(svgSrc).not.toContain('invert(');

  // Switching back to Light hides the canvas toggle
  await themeBtn.click();
  expect(await f.evaluate(() => document.documentElement.dataset.afTheme)).toBe('light');
  await expect(canvasBtn).toBeHidden();
  expect(errors).toEqual([]);
});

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
