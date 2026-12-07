// TB1: the toolbox (工具箱) holds small apps; the first is PCB trace width. It opens from the start board's tool
// cards and from the top bar, shows the app list and the app, follows the language, and Esc / × close it.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('toolbox opens the PCB trace width app; numbers, language and closing', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const tile = app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox');
  await expect(tile).toBeVisible();
  await expect(app.locator('.af2-start-top .af2-tool-entry.is-toolbox')).toHaveCount(1);
  await tile.click();
  const dlg = app.getByRole('dialog', { name: '工具箱' });
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('.v2f-tb-app[aria-current]')).toContainText('PCB 線寬計算');
  const pcb = app.frameLocator('#v2fToolboxScrim iframe[data-app="pcb-trace"]');
  await expect(pcb.locator('#w')).toHaveText('2.00mm');               // 2 A × 1 mm ÷ 1 oz
  await pcb.locator('#cur').fill('3');
  await pcb.locator('#ozc button', { hasText: '2 oz' }).click();
  await expect(pcb.locator('#w')).toHaveText('1.50mm');               // 3 A × 1 mm ÷ 2 oz
  await expect(pcb.locator('#ozc button[aria-pressed="true"]')).toHaveText('2 oz');
  await expect(pcb.locator('#tbl tbody tr.on td').first()).toHaveText('3 A');
  // IPC-2221 external, ΔT 10 °C, 3 A, 2 oz ≈ 0.68 mm (74.2 mil² ÷ 2.756 mil = 26.9 mil)
  const ipc = await engine(page).evaluate(() => document.querySelector('#v2fToolboxScrim iframe').contentWindow.afPcbTrace.ipcW(3, 2, 10, 'ext'));
  expect(ipc).toBeCloseTo(0.683, 2);
  await expect(pcb.locator('#svg rect').nth(3)).toBeAttached();
  // a rule narrower than IPC is flagged
  await pcb.locator('#base').fill('0.2');
  await expect(pcb.locator('#sum .badge.bad')).toBeVisible();
  // Esc closes, the inputs are kept on the next opening
  await pcb.locator('#cur').press('Escape');
  await expect(dlg).toBeHidden();
  await app.locator('.af2-start-top .af2-tool-entry.is-toolbox').click();
  await expect(pcb.locator('#cur')).toHaveValue('3');
  // English: the window and the app follow the language
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(app.getByRole('dialog', { name: 'Toolbox' })).toBeVisible();
  await expect(pcb.locator('#th')).toHaveText('Common currents (2 oz)');
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
  await app.locator('.v2f-tb-close').click();
  await expect(app.locator('#v2fToolboxScrim')).toBeHidden();
  expect(errors).toEqual([]);
});
