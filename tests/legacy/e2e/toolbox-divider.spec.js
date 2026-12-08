// TB2: Toolbox → 電阻分壓／回授計算. Feedback mode finds standard-value pairs for Vout = Vref·(1 + R1/R2), divider mode
// for Vout = Vin·R2/(R1 + R2); a row of the table picks the pair; worst case uses the tolerances; English follows the UI.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

const E96 = [100,102,105,107,110,113,115,118,121,124,127,130,133,137,140,143,147,150,154,158,162,165,169,174,178,182,187,191,196,200,205,210,215,221,226,232,237,243,249,255,261,267,274,280,287,294,301,309,316,324,332,340,348,357,365,374,383,392,402,412,422,432,442,453,464,475,487,499,511,523,536,549,562,576,590,604,619,634,649,665,681,698,715,732,750,768,787,806,825,845,866,887,909,931,953,976];

test('resistor divider: feedback and divider pairs, pick a row, worst case, English', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox').click();
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await dlg.getByRole('tab', { name: '電阻分壓／回授計算' }).click();
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('電阻分壓／回授計算');
  const rd = app.frameLocator('#v2fToolboxScrim iframe[data-app="divider"]');
  // the E96 table is the standard one
  expect(await engine(page).evaluate(() => document.querySelector('#v2fToolboxScrim iframe[data-app="divider"]').contentWindow.afDivider.SERIES.E96.map(v => Math.round(v * 100)))).toEqual(E96);
  // feedback 3.3 V from 0.8 V, E96, R2 1–100 kΩ: 35.7 kΩ / 11.5 kΩ → 3.283 V
  await expect(rd.locator('#sR1')).toHaveText('35.7 kΩ');
  await expect(rd.locator('#sR2')).toHaveText('11.5 kΩ');
  await expect(rd.locator('#sVout')).toHaveText('3.283V');
  await expect(rd.locator('#tbl tbody tr')).toHaveCount(12);
  // every listed pair really gives its Vout
  const ok = await engine(page).evaluate(() => { const d = document.querySelector('#v2fToolboxScrim iframe[data-app="divider"]').contentWindow.afDivider; return d.search().every(c => Math.abs(0.8 * (1 + c.r1 / c.r2) - c.v) < 1e-9 && c.w.min < c.v && c.v < c.w.max); });
  expect(ok).toBe(true);
  // picking another row updates the results
  const second = rd.locator('#tbl tbody tr').nth(1);
  const r1 = (await second.locator('td').nth(1).textContent()).trim();
  await second.click();
  await expect(rd.locator('#sR1')).toHaveText(r1);
  await expect(rd.locator('#tbl tbody tr.on td').first()).toHaveText('2');
  // divider 12 V → 2.5 V shows the output impedance
  await rd.getByRole('button', { name: '分壓' }).click();
  await rd.locator('#vout').fill('2.5');
  await expect(rd.locator('#wZrow')).toBeVisible();
  const div = await engine(page).evaluate(() => { const d = document.querySelector('#v2fToolboxScrim iframe[data-app="divider"]').contentWindow.afDivider.search()[0]; return [d.r1, d.r2, +(12 * d.r2 / (d.r1 + d.r2)).toFixed(6), +d.v.toFixed(6)]; });
  expect(div[2]).toBe(div[3]);
  expect(Math.abs(div[3] / 2.5 - 1)).toBeLessThan(0.005);
  // an impossible target is explained
  await rd.locator('#vout').fill('20');
  await expect(rd.locator('#wNote .badge.bad')).toBeVisible();
  await rd.locator('#vout').fill('2.5');
  // English
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('Resistor divider');
  await expect(rd.getByRole('button', { name: 'Divider' })).toBeVisible();
  await expect(rd.locator('#modeHint')).toContainText('ADC');
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
  expect(errors).toEqual([]);
});
