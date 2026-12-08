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
  // TB4: IPC-2152 baseline fit, ambient 85 °C, maximum 105 °C → rise 20 °C; 3 A, 2 oz ≈ 0.56 mm (61.1 mil² ÷ 2.756 mil)
  const fit = await engine(page).evaluate(() => { const t = document.querySelector('#v2fToolboxScrim iframe').contentWindow.afPcbTrace;
    return [t.ipcArea(10, 20), t.ipcW(2, 1, 10), t.ipcW(3, 2, 20)]; });
  expect(fit[0]).toBeCloseTo(513.1, 0);                                 // SMPS.us: 10 A, 20 °C → 513.1 mil² (chart 500)
  expect(fit[1]).toBeCloseTo(1.005, 2);                                 // 2 A, 10 °C, 1 oz → 1.005 mm
  expect(fit[2]).toBeCloseTo(0.564, 2);
  await expect(pcb.locator('#ipc')).toHaveText('0.56mm');
  await expect(pcb.locator('#svg rect').nth(3)).toBeAttached();
  // a hotter ambient leaves less rise and needs a wider trace (85 °C → 0.56 mm, 95 °C → 1.05 mm)
  await expect(pcb.locator('#dtHint')).toHaveText('允許溫升 = 105 − 85 = 20 °C。環境越熱，允許溫升越小，IPC 最小線寬越寬。');
  await expect(pcb.locator('#dtCmp')).toHaveText('例：環境 85 °C → 最小 0.56 mm；環境 95 °C（更熱）→ 最小 1.05 mm（更寬）。');
  // TB5: the chart lookup (like IPC-2221 Fig. 6-4): IPC minimum path, and the rule width's own rise → trace temperature
  expect(await engine(page).evaluate(() => { const t = document.querySelector('#v2fToolboxScrim iframe').contentWindow.afPcbTrace; return t.riseFor(3, t.ipcArea(3, 20)); })).toBeCloseTo(20, 3);
  await expect(pcb.locator('#csvg polyline').first()).toBeAttached();
  await expect(pcb.locator('#csum')).toContainText('3.0 A 與 20 °C 曲線交於 61 mil² → 2 oz 線寬 0.56 mm');
  await expect(pcb.locator('#csum')).toContainText('約升溫 6.8 °C → 線路約 91.8 °C');
  await pcb.locator('#amb').fill('95');
  await expect(pcb.locator('#ipc')).toHaveText('1.05mm');
  await expect(pcb.locator('#csum')).toContainText('線路約 101.8 °C');            // same trace, 10 °C hotter ambient
  await expect(pcb.locator('#dtWarn')).toBeHidden();
  await pcb.locator('#amb').fill('104');                                 // 1 °C rise: outside the fit, flagged
  await expect(pcb.locator('#dtWarn')).toBeVisible();
  await pcb.locator('#amb').fill('110');                                 // above the maximum: no result
  await expect(pcb.locator('#ipc')).toHaveText('—mm');
  await expect(pcb.locator('#amb')).toHaveAttribute('aria-invalid', 'true');
  await pcb.locator('#amb').fill('85');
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
