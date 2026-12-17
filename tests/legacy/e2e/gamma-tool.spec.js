// module: tools:gamma — v2-fix T1: Gamma Tuner is the fifth built-in tool. It is listed on the start screen
// (a tile in 小工具 and a button in the top bar, like the other tools), opens in the tool window, works inside
// (VLC tuning with tie-point VLC, curve comparison, gray tracking), closes with × / Esc / the backdrop, and keeps its data between
// openings. The page is legacy/tools/gamma-tuner.html, embedded by tools/patches.mjs (@embed).
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

const FRAME = 'iframe.af2-tool-frame[title="Gamma Tuner"]';

test('Gamma Tuner: listed with the other tools, works inside, closes and keeps its data', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  // listed: six tiles (five tools + Toolbox) in each 小工具 section (the start form and the board both have one), Gamma Tuner after
  // Pattern Generator; a button in the top bar
  const homes = app.locator('.af2-tools-home'), n = await homes.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) await expect(homes.nth(i).locator('.af2-tool-tile')).toHaveCount(7); // TB1 adds Toolbox, FP1 FPC Pinout Planner
  const home = app.locator('.af2-tools-home:visible').first();
  expect(await home.locator('.af2-tool-tile strong').allTextContents()).toEqual(['RSI BOM Converter', 'EDID Generator', 'Hex/Bin Editor & Compare', 'Pattern Generator', 'Gamma Tuner', 'FPC Pinout Planner', 'Tool Box']);
  await expect(app.locator('.af2-tools-home.is-board .af2-tool-tile.is-gamma')).toBeVisible();

  // open from the tile; the tool is in ArchFlow mode (close button, no language switch of its own)
  await home.locator('.af2-tool-tile.is-gamma').click();
  const frame = app.locator(FRAME), tool = app.frameLocator(FRAME);
  await expect(frame).toBeVisible();
  await expect(tool.locator('body')).toContainText('量測數據', { timeout: 15000 });
  await expect(tool.locator('#bClose')).toBeVisible();
  await expect(tool.locator('#lang')).toBeHidden();

  // works: VLC sample → summary and export; gray tracking sample → CIE chart and NTSC
  await tool.locator('#bSample').click();
  await expect(tool.locator('#sum')).toContainText('2.200');
  await expect(tool.locator('#bCopy')).toBeEnabled();
  // tie-point VLC: 20 evenly spaced points by default, adjustable, marked on the chart
  await expect(tool.locator('#tpBody tr')).toHaveCount(20);
  await expect(tool.locator('#chPG .mark')).toHaveCount(20);
  await tool.locator('#tpN').fill('9');
  await expect(tool.locator('#tpBody tr')).toHaveCount(9);
  expect(await tool.locator('#tpBody tr td:nth-child(2)').allTextContents()).toEqual(['0', '32', '64', '96', '128', '159', '191', '223', '255']);
  await tool.locator('[data-tpm=custom]').click(); await tool.locator('#tpList').fill('0 3 7 15 31 63 127 255');
  await expect(tool.locator('#tpBody tr')).toHaveCount(8);
  await tool.locator('[data-v=gt]').click(); await tool.locator('#tSampleBtn').click();
  await expect(tool.locator('#tSum')).toContainText('NTSC');
  await expect(tool.locator('#tXY svg')).toBeVisible();

  // Esc inside the tool closes it; reopening from the top-bar button finds the same data
  await tool.locator('#tSum').click();
  await page.keyboard.press('Escape');
  await expect(frame).toBeHidden();
  await expect(app.getByRole('heading', { level: 1, name: '建立新專案' })).toBeVisible();
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-gamma').click();
  await expect(frame).toBeVisible();
  await expect(tool.locator('#tSum')).toContainText('NTSC');
  // the × button and the backdrop close it too
  await tool.locator('#bClose').click(); await expect(frame).toBeHidden();
  await engine(page).evaluate(() => window.afGamma.open()); await expect(frame).toBeVisible();
  await app.locator('#v2fGammaScrim').click({ position: { x: 5, y: 5 } }); await expect(frame).toBeHidden();
  expect(errors).toEqual([]);
});

test('Gamma Tuner follows the ArchFlow language', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: 'English' }).click();
  await expect(app.getByRole('heading', { level: 1, name: 'New project' })).toBeVisible({ timeout: 20000 });
  const tile = app.locator('.af2-tools-home:visible .af2-tool-tile.is-gamma').first();
  await expect(tile).toContainText(/gamma/i);
  await tile.click();
  await expect(app.frameLocator(FRAME).locator('body')).toContainText('Measurements', { timeout: 15000 });
  expect(errors).toEqual([]);
});
