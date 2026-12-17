// UX3 (critique 2026-12-08 T1): with a project open the tools could not be reached (only from the start screen;
// Ctrl+K 「找不到「PCB」」). Now the editor's top bar has 「小工具」 and the palette lists matching tools.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('the editor opens the tools from the top bar and from Ctrl+K', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  expect(await engine(page).evaluate(() => window.afEditorTools.list())).toEqual(['pcb-trace', 'divider', 'units', 'delay-softstart', 'lcd-bandwidth', 'tddi-touch', 'bom', 'edid', 'hex', 'pg', 'gamma', 'fpc-pinout']);
  // top bar menu
  const btn = app.getByRole('button', { name: '小工具' });
  await btn.click();
  const menu = app.getByRole('menu', { name: '小工具' });
  await expect(menu.getByRole('menuitem')).toHaveCount(12);
  await expect(menu.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(btn).toBeFocused();
  await btn.click();
  await menu.getByRole('menuitem', { name: '單位換算' }).click();
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('單位換算');
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  // a shell tool (EDID) from the menu
  await btn.click();
  await menu.getByRole('menuitem', { name: 'EDID Generator' }).click();
  await expect(app.locator('iframe.af2-tool-frame[title="EDID Generator"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(app.locator('iframe.af2-tool-frame[title="EDID Generator"]')).toBeHidden();
  // Ctrl+K: nothing among the commands, the tool is listed and Enter opens it
  await page.keyboard.press('Control+k');
  await expect(app.locator('.af2-palette input')).toBeFocused();   // typed before the palette has the focus, the letters are lost
  await page.keyboard.type('PCB');
  await expect(app.locator('.af2-palette .af2-pal-empty')).toBeVisible();
  await expect(app.locator('.af2-palette .v2f-pal-tool')).toHaveText(['PCB 線寬計算']);
  await page.keyboard.press('Enter');
  await expect(app.locator('.af2-palette')).toBeHidden();
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('PCB 線寬計算');
  expect(errors).toEqual([]);
});
