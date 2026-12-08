// TB1: the Toolbox holds small apps; the first is PCB trace width. It opens from the start board's tool cards and
// from the top bar; its title bar has the name (English in both languages) and one tab per app; it follows the
// language, and Esc / × close it.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('toolbox opens the PCB trace width app; numbers, language and closing', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const tile = app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox');
  await expect(tile).toBeVisible();
  await expect(app.locator('.af2-start-top .af2-tool-entry.is-toolbox')).toHaveCount(1);
  await tile.click();
  await expect(tile.locator('strong')).toHaveText('Tool Box');
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('PCB 線寬計算');
  await expect(dlg.getByRole('tab', { selected: true })).toBeFocused();
  const box = await dlg.locator('.v2f-tb-stage').boundingBox(), whole = await dlg.boundingBox();
  expect(box.width).toBeGreaterThan(whole.width - 2);                 // the app gets the full width (no side list)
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
  // the rise limit says its direction: a cooler limit needs a wider trace (3 A, 2 oz: 10 °C → 0.68 mm, 5 °C → 1.04 mm)
  await expect(pcb.locator('label[for="dt"]')).toHaveText('溫升上限');
  await expect(pcb.locator('#dtCmp')).toHaveText('例：上限 10 °C → 最小 0.68 mm；降到 5 °C（更涼）→ 最小 1.04 mm（更寬）。');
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
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('PCB trace width');
  await expect(pcb.locator('#th')).toHaveText('Common currents (2 oz)');
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
  await app.locator('.v2f-tb-close').click();
  await expect(app.locator('#v2fToolboxScrim')).toBeHidden();
  expect(errors).toEqual([]);
});

// TB1 fix (V2.16.4): before the toolbox was ever opened its Esc handler swallowed every Escape, so the export
// dialog no longer closed with Esc.
test('Esc still closes the export dialog when the toolbox has never been opened', async ({ page }) => {
  const { app } = await openIndex(page);
  await createProject(page, app, { name: 'E2E Esc', start: '範本' });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await expect(app.locator('#exportDialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(app.locator('#exportDialog')).toBeHidden();
});

// CR13: the toolbox window is modal: Tab and Shift+Tab stay inside it (they used to walk into the page underneath);
// closing gives the page back and focus returns to the button that opened it.
test('Tab stays in the toolbox window; the page underneath comes back on close', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  const entry = app.locator('.af2-start-top .af2-tool-entry.is-toolbox');
  await entry.click();
  await expect(app.getByRole('dialog', { name: 'Tool Box' })).toBeVisible();
  const f = engine(page);
  const where = () => f.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? 'body' : a.closest('#v2fToolboxScrim') ? 'toolbox' : 'outside:' + (a.className || a.tagName); });
  const seen = new Set();
  for (const k of ['Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) { await page.keyboard.press(k); seen.add(await where()); }
  expect([...seen].filter(w => w.startsWith('outside'))).toEqual([]);
  // past the first element focus may leave for the host page (like the browser's own bar); Tab comes back into the window
  for (let i = 0; i < 3 && await where() !== 'toolbox'; i++) await page.keyboard.press('Tab');
  expect(await where()).toBe('toolbox');
  await page.keyboard.press('Escape');
  await expect(app.locator('#v2fToolboxScrim')).toBeHidden();
  expect(await f.evaluate(() => document.querySelectorAll('[inert]').length)).toBe(0);
  await expect(entry).toBeFocused();
  expect(errors).toEqual([]);
});
