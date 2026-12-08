// TB1: the Toolbox holds small apps; the first is PCB trace width. It opens from the start board's tool cards and
// from the top bar; its title bar has the name (English in both languages) and one tab per app; it follows the
// language, and Esc / × close it.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('toolbox opens the PCB trace width app; numbers, language and closing', async ({ page }) => {
  test.slow();                                                           // many steps (TB1–TB8); near 60 s under the full run's load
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
  await expect(pcb.locator('#w')).toHaveText('2.00mm');               // 2 A × 1 mm ÷ 1 oz, at the rule's own 25 °C
  await pcb.locator('#cur').fill('3');
  await pcb.locator('#ozc button', { hasText: '2 oz' }).click();
  await expect(pcb.locator('#w')).toHaveText('1.50mm');               // 3 A × 1 mm ÷ 2 oz
  await expect(pcb.locator('#ozc button[aria-pressed="true"]')).toHaveText('2 oz');
  await expect(pcb.locator('#tbl tbody tr.on td').first()).toHaveText('3 A');
  // IPC-2152 baseline fit (SMPS.us: 10 A, 20 °C → 513.1 mil², chart 500; 2 A, 10 °C, 1 oz → 1.005 mm)
  const t = await engine(page).evaluate(() => { const p = document.querySelector('#v2fToolboxScrim iframe').contentWindow.afPcbTrace;
    return [p.ipcArea(10, 20), p.ipcW(2, 1, 10), p.riseFor(3, p.ipcArea(3, 20)), p.suggestW(3, 1, 1, 50), p.suggestW(1, 1, 1, 35)]; });
  expect(t[0]).toBeCloseTo(513.1, 0);
  expect(t[1]).toBeCloseTo(1.005, 2);
  expect(t[2]).toBeCloseTo(20, 3);
  expect(t[3]).toBeCloseTo(3.61, 2);                                  // TB6: 25 °C rule kept at 50 °C, limit 125 °C
  expect(t[4]).toBeCloseTo(1.06, 2);
  // TB6: only the ambient is asked; a hotter ambient keeps the rule's margin with a wider trace
  await pcb.locator('#ambc button', { hasText: '50 °C' }).click();
  await expect(pcb.locator('#w')).toHaveText('1.80mm');               // 1.50 mm × 1.20
  await expect(pcb.locator('#wSub')).toHaveText('規範線寬 × 1.20');
  await expect(pcb.locator('#rw')).toHaveText('1.50mm');
  await expect(pcb.locator('#tbl thead th.amb-on')).toHaveText('50 °C');
  await expect(pcb.locator('#tbl tbody tr.on td.amb-on')).toHaveText('1.80');
  await expect(pcb.locator('#svg rect').nth(3)).toBeAttached();
  await expect(pcb.locator('#ambWarn')).toBeHidden();
  // the rise and the chart lookup stay in the collapsed technical details
  await expect(pcb.locator('#tech')).not.toHaveAttribute('open', '');
  await pcb.locator('#tech summary').click();
  await expect(pcb.locator('#fRise')).toHaveText('75 °C');
  await expect(pcb.locator('#csvg polyline').first()).toBeAttached();
  await expect(pcb.locator('#csum')).toContainText('建議線寬 1.80 mm');
  // TB7: the chart can switch to IPC-2221 (formula of Fig. 6-4, external / internal) for comparison; the result stays IPC-2152
  expect(await engine(page).evaluate(() => document.querySelector('#v2fToolboxScrim iframe').contentWindow.afPcbTrace.area2221(3, 10, 0.048))).toBeCloseTo(74.2, 1);
  await expect(pcb.locator('#cTitle')).toHaveText('IPC-2152 圖表查詢');
  await pcb.locator('#std button[data-v="int"]').click();
  await expect(pcb.locator('#cTitle')).toHaveText('IPC-2221 圖表對照（內層）');
  await expect(pcb.locator('#stdNote')).toContainText('僅供對照，建議線寬仍依 IPC-2152');
  await expect(pcb.locator('#stdNote')).toContainText('IPC-2152 0.20 mm，IPC-2221 內層 0.52 mm（寬 160%）');
  await expect(pcb.locator('#csum')).toContainText('最小線寬（IPC-2221 內層）');
  await expect(pcb.locator('#w')).toHaveText('1.80mm');
  await pcb.locator('#std button[data-v="2152"]').click();
  // TB8: the conversion card is collapsed; each group converts as you type; the trace resistance follows the suggested width
  await expect(pcb.locator('#conv')).not.toHaveAttribute('open', '');
  await pcb.locator('#conv summary').click();
  await pcb.locator('[data-g="len"][data-u="mil"]').fill('8');
  await expect(pcb.locator('[data-g="len"][data-u="mm"]')).toHaveValue('0.2032');
  await pcb.locator('[data-g="len"][data-u="mm"]').fill('1');
  await expect(pcb.locator('[data-g="len"][data-u="mil"]')).toHaveValue('39.3701');
  await pcb.locator('[data-g="cu"][data-u="oz"]').fill('2');
  await expect(pcb.locator('[data-g="cu"][data-u="um"]')).toHaveValue('70');
  await pcb.locator('[data-g="area"][data-u="mm2"]').fill('0.5');
  await expect(pcb.locator('#awg')).toHaveText('約等於 AWG 20 導線（0.518 mm²）。');
  await pcb.locator('[data-g="temp"][data-u="f"]').fill('185');
  await expect(pcb.locator('[data-g="temp"][data-u="c"]')).toHaveValue('85');
  await expect(pcb.locator('#rW')).toHaveValue('1.80');               // 3 A, 2 oz, 100 mm: 13.65 mΩ at 20 °C
  await expect(pcb.locator('#rNote')).toContainText('20 °C 時 13.65 mΩ');
  await expect(pcb.locator('#rR')).toHaveText('15.56 mΩ');            // at 50 °C + 5.6 °C rise
  await expect(pcb.locator('#rV')).toHaveText('46.7 mV');
  await pcb.locator('#rW').fill('0.9');                                 // half the width: twice the resistance at 20 °C
  await expect(pcb.locator('#rNote')).toContainText('20 °C 時 27.30 mΩ');
  await pcb.locator('#rSync').click();
  await expect(pcb.locator('#rW')).toHaveValue('1.80');
  // close to the limit: flagged; at or above it: no result
  await pcb.locator('#amb').fill('110');
  await expect(pcb.locator('#ambWarn')).toContainText('建議改用較厚的銅');
  await pcb.locator('#amb').fill('130');
  await expect(pcb.locator('#w')).toHaveText('—mm');
  await expect(pcb.locator('#amb')).toHaveAttribute('aria-invalid', 'true');
  await pcb.locator('#amb').fill('50');
  // Esc closes, the inputs are kept on the next opening
  await pcb.locator('#cur').press('Escape');
  await expect(dlg).toBeHidden();
  await app.locator('.af2-start-top .af2-tool-entry.is-toolbox').click();
  await expect(pcb.locator('#cur')).toHaveValue('3');
  // English: the window and the app follow the language
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('PCB trace width');
  await expect(pcb.locator('#th')).toHaveText('Derating: suggested width by ambient (mm, 2 oz, limit 125 °C)');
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
