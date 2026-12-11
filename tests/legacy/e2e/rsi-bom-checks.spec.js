// module: tools:bom — the RSI BOM Converter's BOM checks (v2-fix RBB): quantities against reference designators, one
// part number with different results, units written several ways (unified in Specifications on request), columns
// and cells the rules need. tests/legacy/fixtures/rsi-bom/checks.xlsx (make.py) holds one of each.
import { test, expect } from '@playwright/test';
import { openPage, load, exportRules, download, infoSheet } from './rsi-bom-shared.js';

const findings = rsi => rsi.locator('.checks .chk-group').evaluateAll(gs => gs.map(g => [g.dataset.kind,
  [...g.querySelectorAll('li')].map(li => [[...li.querySelectorAll('.rowchip')].map(b => b.textContent).join(' '), li.querySelector('.chk-text').innerText, li.querySelector('.btn')?.textContent ?? ''])]));
const tab = rsi => rsi.getByRole('tab', { name: /BOM 檢查/ });
const specOf = (rsi, src) => rsi.locator('.tbl tbody tr').filter({ has: rsi.locator('td.c-src', { hasText: new RegExp(`^${src}$`) }) }).locator('td.c-spec');

test('RBB: counting reference designators', async ({ page }) => {
  await openPage(page);
  expect(await page.evaluate(() => ['C1-C12', 'C1 - C4', 'L1~L2', 'R1, R2 R3', 'R1,R2;R3、R4', 'U1', '', 'C5-B8', 'C9-C2', 'FB1-FB3,FB7'].map(window.__rsi.countRefs)))
    .toEqual([12, 4, 2, 3, 4, 1, 0, 1, 1, 4]); // a range that cannot be read (other letters, backwards) counts as one
});

test('RBB: the checks list each problem with its rows, and a row opens in the result', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await expect(tab(rsi)).toHaveText('BOM 檢查7');
  await tab(rsi).click();
  expect(await findings(rsi)).toEqual([
    ['qty', [['列 3', '28.10404.0K1數量 3，零件位置「C5-C8」共 4 個', '']]],
    ['dup', [['列 2 列 3', '28.10404.0K1列 2：Capacitor · 0.1uF/X7R/0402/16V/GRM155R71C104KA88D\n列 3：Capacitor · 0.1UF/X7R/0402/16 V/GRM155R71C104KA88D', '']]],
    ['unit', [
      ['列 2 列 3 列 4', 'Value：「uF」（列 2）、「UF」（列 3）、「µF」（列 4）', '統一為「uF」'],
      ['列 2 列 3 列 4 列 7', 'Rate_Voltage：「V」（列 2、7）、「V」前有空格（列 3）、沒有單位（列 4）', '統一為「V」'],
    ]],
    ['column', [
      ['', 'BOM 沒有 Tolerance 欄；33 Resistor、18 Inductor 的規則會用到', ''],
      ['', 'BOM 沒有 Maximum_Rate_Current 欄；18 Inductor 的規則會用到', ''],
    ]],
    ['empty', [['列 7', '40.DIO00001.001Maker 空白', '']]],
  ]);
  await rsi.locator('.chk-group[data-kind=qty] .rowchip').click();
  await expect(rsi.getByRole('tab', { name: '轉換結果' })).toHaveAttribute('aria-selected', 'true');
  const row = rsi.locator('.tbl tbody tr.flash');
  await expect(row.locator('td.c-src')).toHaveText('3');
  await expect(row.locator('.type-btn')).toBeFocused();
  expect(errors).toEqual([]);
});

test('RBB: unifying a unit changes Specifications only, is kept with the rules and can be undone', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await tab(rsi).click();
  await rsi.getByRole('button', { name: '統一為「V」' }).click();
  await expect(rsi.locator('.toast')).toContainText('已統一 Rate_Voltage 的寫法為「V」（只改 Specifications，不改原檔）。');
  await expect(tab(rsi)).toHaveText('BOM 檢查6');
  await rsi.getByRole('button', { name: '統一為「uF」' }).click();
  // rows 2 and 3 now give the same result, so the part number no longer conflicts
  await expect(tab(rsi)).toHaveText('BOM 檢查4');
  expect((await findings(rsi)).map(g => g[0])).toEqual(['qty', 'column', 'empty']);
  await rsi.getByRole('tab', { name: '轉換結果' }).click();
  await expect(specOf(rsi, 3)).toHaveText('0.1uF/X7R/0402/16V/GRM155R71C104KA88D');
  await expect(specOf(rsi, 4)).toHaveText('22uF/X5R/0805/25V/CL21A226MAQNNNE');
  // in the rules: listed under Format, exported, and removable
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  await expect(rsi.locator('.fmt .repl code')).toHaveText(['Rate_Voltage「16 V」→「16V」', 'Rate_Voltage「25」→「25V」', 'Value「0.1UF」→「0.1uF」', 'Value「22µF」→「22uF」']);
  expect((await exportRules(page, rsi)).json.config.replacements).toEqual([
    { field: 'Rate_Voltage', from: '16 V', to: '16V' }, { field: 'Rate_Voltage', from: '25', to: '25V' },
    { field: 'Value', from: '0.1UF', to: '0.1uF' }, { field: 'Value', from: '22µF', to: '22uF' },
  ]);
  await rsi.getByRole('button', { name: '移除統一寫法 Rate_Voltage 25' }).click();
  await expect(specOf(rsi, 4)).toHaveText('22uF/X5R/0805/25/CL21A226MAQNNNE');
  await expect(tab(rsi)).toHaveText('BOM 檢查5');
  for (let i = 0; i < 3; i++) await rsi.locator('.fmt .repl .ib').first().click();
  await expect(rsi.locator('.fmt .repl')).toHaveCount(0);
  expect((await exportRules(page, rsi)).json.config).not.toHaveProperty('replacements'); // the file is as before
  await expect(tab(rsi)).toHaveText('BOM 檢查7');
  expect(errors).toEqual([]);
});

test('RBB: the 轉換資訊 sheet sums up the checks', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  const info = infoSheet((await download(page, rsi)).buf);
  expect(Object.values(info.rows).find(l => l[0] === 'BOM 檢查')).toEqual(['BOM 檢查', '數量與零件位置數不符 1、同料號不同規格 1、單位寫法不一 2、缺少欄位 2、缺少資料 1']);
  expect(errors).toEqual([]);
});
