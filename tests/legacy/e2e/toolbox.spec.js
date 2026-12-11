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
  await expect(app.locator('.af2-start-top .af2-tool-entry.is-toolbox')).toHaveAttribute('data-tip', /^Tool Box — /);   // UX20: icon in the top bar, named in its hint (VS39: the app's tooltip)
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
  await expect(pcb.locator('#wSub')).toHaveText('規範線寬 × 1.20 · 依 IPC-2152 換算環境溫度');   // UX10: the basis next to the result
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
  // TB8/TB9: the voltage-drop card follows the suggested width; the unit conversion moved to its own Tool Box app
  await expect(pcb.locator('[data-g]')).toHaveCount(0);
  await expect(pcb.locator('#rW')).toHaveValue('1.80');               // 3 A, 2 oz, 100 mm: 13.65 mΩ at 20 °C
  await expect(pcb.locator('#rNote')).toContainText('20 °C 時 13.65 mΩ');
  await expect(pcb.locator('#rR')).toHaveText('15.56 mΩ');            // at 50 °C + 5.6 °C rise
  await expect(pcb.locator('#rV')).toHaveText('46.7 mV');
  await pcb.locator('#rW').fill('0.9');                                 // half the width: twice the resistance at 20 °C
  await expect(pcb.locator('#rNote')).toContainText('20 °C 時 27.30 mΩ');
  await pcb.locator('#rSync').click();
  await expect(pcb.locator('#rW')).toHaveValue('1.80');
  // TB9: the allowed drop in reverse (100 mV): longest run at 1.80 mm, narrowest width for 100 mm, and which one sets the width
  await expect(pcb.locator('#rLmax')).toHaveText('214 mm');
  await expect(pcb.locator('#rBy')).toHaveText('溫度：1.80 mm');
  await pcb.locator('#rMax').fill('20');
  await expect(pcb.locator('#rV')).toHaveClass(/bad/);
  await expect(pcb.locator('#rBy')).toContainText('壓降：');
  const wmin = (await pcb.locator('#rWmin').textContent()).replace(' mm', '');
  await pcb.locator('#rW').fill(wmin);                                   // at that width the drop is the allowed 20 mV
  await expect(pcb.locator('#rV')).toHaveText(/^(19\.9|20\.0|20\.1) mV$/);
  await pcb.locator('#rMax').fill('100');
  await pcb.locator('#rSync').click();
  // close to the limit: flagged; at or above it: no result
  await pcb.locator('#amb').fill('110');
  await expect(pcb.locator('#ambWarn')).toContainText('建議改用較厚的銅');
  await pcb.locator('#amb').fill('130');
  await expect(pcb.locator('#w')).toHaveText('—mm');
  await expect(pcb.locator('#amb')).toHaveAttribute('aria-invalid', 'true');
  await pcb.locator('#amb').fill('50');
  // UX10/T3: a bad current is flagged under 電流, not under 環境溫度, and the drawing is cleared
  await pcb.locator('#cur').fill('-3');
  await expect(pcb.locator('#curErr')).toHaveText('電流要大於 0 A。');
  await expect(pcb.locator('#ambWarn')).toBeHidden();
  expect(await pcb.locator('#svg').evaluate(e => e.childElementCount)).toBe(0);
  await pcb.locator('#cur').fill('3');
  await expect(pcb.locator('#curErr')).toBeHidden();
  await expect(pcb.locator('#svg rect').first()).toBeAttached();
  // Esc closes, the inputs are kept on the next opening
  await pcb.locator('#cur').press('Escape');
  await expect(dlg).toBeHidden();
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox').click();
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

// TB11: the IPC-2221 card puts the internal / external minimum widths (DigiKey's formula) next to the suggestion,
// for a temperature rise the user sets (10 °C by default); the suggestion itself still follows IPC-2152.
test('PCB trace width: IPC-2221 check card (internal / external minimum)', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await engine(page).evaluate(() => window.afToolbox.open('pcb-trace'));
  const pcb = app.frameLocator('#v2fToolboxScrim iframe[data-app="pcb-trace"]');
  await expect(pcb.locator('#w')).toHaveText('2.00mm');
  await expect(pcb.locator('#iRise')).toHaveValue('10');
  await expect(pcb.locator('#iInt')).toHaveText('2.03 mm · 80.0 mil');     // 2 A, 1 oz, 10 °C (same as DigiKey)
  await expect(pcb.locator('#iExt')).toHaveText('0.78 mm · 30.8 mil');
  await expect(pcb.locator('#iBy')).toHaveText('只夠外層（內層要 2.03 mm）');
  await expect(pcb.locator('#iBy')).toHaveClass(/bad/);
  await expect(pcb.locator('#iNote')).not.toHaveClass(/warn/);
  await pcb.locator('#cur').fill('1');                                   // 1.00 mm against an internal minimum of 0.78 mm
  await expect(pcb.locator('#iBy')).toHaveText('兩層都夠（內層的 1.3 倍）');
  await expect(pcb.locator('#iBy')).toHaveClass(/ok/);
  await pcb.locator('#amb').fill('85');                                  // the ambient changes the suggestion, not IPC-2221
  await expect(pcb.locator('#iInt')).toHaveText('0.78 mm · 30.8 mil');
  await pcb.locator('#amb').fill('25');
  await pcb.locator('#iRise').fill('5');                                 // below the charts: extrapolated, flagged
  await expect(pcb.locator('#iNote')).toHaveClass(/warn/);
  await expect(pcb.locator('#iNote')).toContainText('超出 IPC-2221 曲線範圍');
  const k = await pcb.locator('body').evaluate(() => [window.afPcbTrace.w2221(1, 1, 5, 0.024), window.afPcbTrace.w2221(1, 1, 5, 0.048)]);
  expect(k[0] / 1.190113261).toBeCloseTo(1, 4);                          // DigiKey's 1 A, 1 oz, 5 °C example
  expect(k[1] / 0.0254 / 18.01112293).toBeCloseTo(1, 4);
  await pcb.locator('#iRise').fill('0');
  await expect(pcb.locator('#iRise')).toHaveAttribute('aria-invalid', 'true');
  await expect(pcb.locator('#iInt')).toHaveText('—');
  await expect(pcb.locator('#iNote')).toHaveText('溫升要大於 0 °C。');
  await pcb.locator('#iRise').fill('10');
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(pcb.locator('#i21 h2')).toHaveText('IPC-2221 check (internal / external minimum)');
  await expect(pcb.locator('#iBy')).toHaveText('Enough for both (1.3× internal)');
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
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
  const entry = app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox');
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
  // the toolbox releases everything it made inert; on the start screen the editor chrome stays inert (AC1)
  expect(await f.evaluate(() => [...document.querySelectorAll('[inert]')].filter(e => !window.afStartInert.inert().includes(e.id || e.className || e.tagName)).length)).toBe(0);
  await expect(entry).toBeFocused();
  expect(errors).toEqual([]);
});
