// TB5: Toolbox → RC 延遲／軟啟動計算. RC charge / discharge / current-source delays with tolerances and threshold
// min–max, R from a wanted delay (E96); soft-start inrush, switch energy and the shortest rise time for a current
// limit; listed in the editor's tool search; English follows the UI.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

const win = 'document.querySelector(\'#v2fToolboxScrim iframe[data-app="delay-softstart"]\').contentWindow';

test('RC delay / soft-start: delays with tolerances, R from delay, inrush and energy, English', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox').click();
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await dlg.getByRole('tab', { name: 'RC 延遲／軟啟動計算' }).click();
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('RC 延遲／軟啟動計算');
  const f = app.frameLocator('#v2fToolboxScrim iframe[data-app="delay-softstart"]');
  const stat = i => f.locator('#stats .stat').nth(i);
  // 3.3 V through 100 kΩ into 100 nF, threshold 1.2 V: t = 10 ms × ln(3.3 / 2.1) = 4.52 ms
  await expect(stat(0).locator('.val')).toHaveText('4.52 ms');
  await expect(stat(1).locator('.val')).toContainText('3.22 ms');
  await expect(stat(1).locator('.val')).toContainText('6.13 ms');
  await expect(f.locator('#tbl tbody tr')).toHaveCount(3);
  const t = await engine(page).evaluate(w => { const a = eval(w).afDelaySoft; return a.delayOf('chg', { vs: 3.3, v0: 0, th: 1.2, R: 100e3, C: 100e-9 }); }, win);
  expect(Math.abs(t - 1e-2 * Math.log(3.3 / 2.1))).toBeLessThan(1e-12);
  // R for 20 ms → 442.5 kΩ, E96 442 kΩ
  await f.getByRole('button', { name: '由延遲反算 R' }).click();
  await f.locator('#dT').fill('20m');
  await expect(stat(0).locator('.s')).toContainText('E96：442 kΩ');
  await expect(f.locator('#dR')).toHaveValue('442k');
  await f.getByRole('button', { name: '算延遲時間' }).click();
  await f.locator('#dR').fill('100k');
  // an internal pull-down that keeps the pin below the threshold is explained
  await f.locator('#dPd summary').click();
  await f.locator('#dRpd').fill('50k');
  await expect(stat(0)).toContainText('1.100 V');
  await f.locator('#dRpd').fill('');
  // current source: 10 nF, 5 µA, 1.2 V → 2.4 ms
  await f.getByRole('button', { name: '電流源' }).click();
  await expect(stat(0).locator('.val')).toHaveText('2.4 ms');
  // soft-start: 3.3 V, 1 ms, 47 µF, 10 Ω → 155 mA + 330 mA
  await f.getByRole('button', { name: '軟啟動' }).click();
  await expect(stat(0).locator('.val')).toHaveText('485 mA');
  await expect(f.locator('#tbl tbody tr.on td').first()).toHaveText('1 ms');
  const e = await engine(page).evaluate(w => eval(w).afDelaySoft.ramp({ vin: 3.3, C: 47e-6, rl: 10, lm: 'res' }, 1e-3).E, win);
  expect(Math.abs(e / (0.5 * 47e-6 * 3.3 ** 2 + 3.3 ** 2 * 1e-3 / 60) - 1)).toBeLessThan(0.01);
  // shortest rise time for 500 mA: 47 µF × 3.3 V ÷ (0.5 − 0.33) A = 912 µs
  await f.getByRole('button', { name: '由湧浪上限反推' }).click();
  await expect(stat(1).locator('.val')).toHaveText('912 µs');
  await f.locator('#sIm').fill('200m');
  await expect(stat(0)).toContainText('330 mA');
  await f.locator('#sIm').fill('500m');
  // listed in the editor's tool search data
  expect(await engine(page).evaluate(() => window.afEditorTools.list())).toContain('delay-softstart');
  // English
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('RC delay / soft-start');
  await expect(f.getByRole('button', { name: 'Soft-start' })).toBeVisible();
  await expect(stat(0).locator('.k')).toHaveText('Peak current (capacitor + load)');
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
  expect(errors).toEqual([]);
});
