// TB9: Tool Box → 單位換算: one value in one unit, every unit of the same kind listed with a copy button; common values;
// cross-section shows the closest AWG; the kind and values are remembered; it follows the language.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('unit converter: kinds, conversions, AWG, copy, language', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox').click();
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await dlg.getByRole('tab', { name: '單位換算' }).click();
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('單位換算');
  const u = app.frameLocator('#v2fToolboxScrim iframe[data-app="units"]');
  const row = id => u.locator(`#res li[data-u="${id}"] .v`);
  // length: 10 mil by default
  await expect(u.getByRole('tab', { selected: true })).toHaveText('長度');
  await expect(row('mm')).toHaveText('0.254mm');
  await u.locator('#val').fill('8');
  await expect(row('mm')).toHaveText('0.2032mm');
  await expect(row('µm')).toHaveText('203.2µm');
  await u.getByRole('button', { name: '1 mm', exact: true }).click();
  await expect(row('mil')).toHaveText('39.3701mil');
  // changing the unit keeps the quantity
  await u.locator('#unit').selectOption('mil');
  await expect(u.locator('#val')).toHaveValue('39.3701');
  // copper
  await u.getByRole('tab', { name: '銅厚' }).click();
  await u.getByRole('button', { name: '2 oz', exact: true }).click();
  await expect(row('µm')).toHaveText('70µm');
  await expect(row('mil')).toHaveText('2.75591mil');
  // cross-section with the closest AWG
  await u.getByRole('tab', { name: '截面積' }).click();
  await expect(row('mil²')).toHaveText('775.002mil²');
  await expect(u.locator('#note')).toContainText('最接近 AWG 20 導線（0.518 mm²）');
  // temperature, arrow keys move between kinds
  await u.getByRole('tab', { name: '截面積' }).press('ArrowRight');
  await expect(u.getByRole('tab', { selected: true })).toHaveText('溫度');
  await expect(u.getByRole('tab', { selected: true })).toBeFocused();
  await expect(row('°F')).toHaveText('257°F');
  await u.locator('#unit').selectOption('°F');
  await u.locator('#val').fill('185');
  await expect(row('°C')).toHaveText('85°C');
  // copy one result
  await u.locator('#res li[data-u="°C"] .copy').click();
  await expect(u.locator('#res li[data-u="°C"] .copy')).toHaveText('已複製');
  expect(await u.locator('body').evaluate(() => navigator.clipboard.readText())).toBe('85 °C');
  // remembered on the next opening of the page; English follows the host
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(u.getByRole('tab', { selected: true })).toHaveText('Temperature');
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
  expect(errors).toEqual([]);
});
