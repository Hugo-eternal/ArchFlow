// module: tools:bom — the RSI BOM Converter's version compare (v2-fix RBC): the open BOM against another version,
// both converted with the current rules, matched by part number; added, removed, quantity, specification and places
// (reference designators) changes, copied as a change list. tests/legacy/fixtures/rsi-bom/checks-old.xls (make.py)
// is an earlier version of checks.xlsx with one change of each kind.
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { openPage, load, download, infoSheet, badFiles, DIR } from './rsi-bom-shared.js';

const tab = rsi => rsi.getByRole('tab', { name: /版本比對/ });
const compareInput = rsi => rsi.locator('.cmp-empty input[type=file], .cmp-bar input[type=file]');
// each cell as text; several tags, places or row buttons side by side are joined with " | " as stacked lines are
const lines = rsi => rsi.locator('.cmp-tbl tbody tr').evaluateAll(rs => rs.map(r => [...r.cells].map(c => (c.children.length > 1 ? [...c.children].map(e => e.innerText).join('\n') : c.innerText).replace(/\s*\n\s*/g, ' | ').trim())));
async function compare(rsi, file = 'checks-old.xls') {
  await tab(rsi).click();
  await compareInput(rsi).setInputFiles(path.join(DIR, file));
}
const CHANGES = [
  ['新增', '18.IND00100.0A1', 'Inductor', '2', '10uH/XAL4030-103', 'L1~L2', '列 8'],
  ['移除', '28.47206.0K1', 'Capacitor', '2', '47nF/X7R/0402/50V/GRM155R71H473KA01D', 'C30, C31', ''],
  ['位置', '28.10404.0K1', 'Capacitor', '7', '0.1uF/X7R/0402/16V/GRM155R71C104KA88D | 0.1UF/X7R/0402/16 V/GRM155R71C104KA88D', '+C4 | −C9', '列 2 | 列 3'],
  ['數量 | 位置', '28.22606.0M1', 'Capacitor', '1 | 2', '22µF/X5R/0805/25/CL21A226MAQNNNE', '+C21', '列 4'],
  ['數量 | 位置', '33.10002.0F1', 'Resistor', '4 | 3', '10K/0402/1/16W/RC0402FR-0710KL', '−R4', '列 5 | 列 6'],
  ['規格', '40.DIO00001.001', 'Schottky Diode', '1', 'BAT54C/SOT-23/30V | BAT54/SOT-23/30V', '', '列 7'],
];

test('RBC: expanding reference designators', async ({ page }) => {
  await openPage(page);
  expect(await page.evaluate(() => ['C1-C3, C9', 'L1~L2', 'r01 R2', 'C5-B8', 'TP1、TP2', ''].map(window.__rsi.expandRefs)))
    .toEqual([['C1', 'C2', 'C3', 'C9'], ['L1', 'L2'], ['R1', 'R2'], ['C5-B8'], ['TP1', 'TP2'], []]);
});

test('RBC: an old version shows what was added, removed and changed, and a row opens in the result', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await tab(rsi).click();
  await expect(rsi.locator('.cmp-empty')).toContainText('選另一版 BOM（例如上一版）和目前的檔案比較');
  await compare(rsi);
  // the old file is found like any BOM: sheet BOM, header on row 3, Location read as Part Reference
  await expect(rsi.locator('.cmp-files')).toHaveText('舊版checks-old.xls→新版checks.xlsx');
  await expect(rsi.getByLabel('舊版工作表')).toHaveValue('BOM');
  await expect(rsi.getByLabel('舊版標題列')).toHaveValue('3');
  await expect(rsi.getByLabel('舊版料號欄位')).toHaveValue('Part_Number');
  await expect(tab(rsi)).toHaveText('版本比對6');
  await expect(rsi.locator('.cmp-sum .ctag')).toHaveText(['新增 1', '移除 1', '數量變更 2', '規格變更 1', '位置變更 1']);
  expect(await lines(rsi)).toEqual(CHANGES);
  await rsi.locator('.cmp-tbl tr', { hasText: '40.DIO00001.001' }).getByRole('button', { name: '列 7' }).click();
  await expect(rsi.getByRole('tab', { name: '轉換結果' })).toHaveAttribute('aria-selected', 'true');
  await expect(rsi.locator('.tbl tbody tr.flash td.c-src')).toHaveText('7');
  expect(errors).toEqual([]);
});

test('RBC: swapping, the old file\'s header row, and a file that is the same', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await compare(rsi);
  await rsi.getByRole('button', { name: '對調新舊' }).click();
  await expect(rsi.locator('.cmp-files')).toHaveText('舊版checks.xlsx→新版checks-old.xls');
  const swapped = await lines(rsi);
  expect(swapped.map(l => l.slice(0, 2))).toEqual([['新增', '28.47206.0K1'], ['移除', '18.IND00100.0A1'], ['位置', '28.10404.0K1'], ['數量 | 位置', '28.22606.0M1'], ['數量 | 位置', '33.10002.0F1'], ['規格', '40.DIO00001.001']]);
  expect(swapped[3].slice(3)).toEqual(['2 | 1', '22µF/X5R/0805/25/CL21A226MAQNNNE', '−C21', '列 4']); // rows of the open file
  await rsi.getByLabel('舊版標題列').fill('1'); await rsi.getByLabel('舊版標題列').press('Enter');
  await expect(rsi.locator('.cmp .warn-line')).toHaveText('舊版第 1 列找不到料號欄位，請調整標題列或選擇料號欄位。');
  await expect(rsi.locator('.cmp-tbl')).toHaveCount(0);
  await expect(rsi.getByRole('button', { name: '複製變更清單' })).toBeDisabled();
  await rsi.getByLabel('舊版標題列').fill('3'); await rsi.getByLabel('舊版標題列').press('Enter');
  await expect(rsi.locator('.cmp-tbl tbody tr')).toHaveCount(6);
  // the same file: no differences; a file that cannot be read keeps the comparison and says why
  await rsi.locator('.cmp-bar input[type=file]').setInputFiles(path.join(DIR, 'checks.xlsx'));
  await expect(rsi.locator('.cmp .checks-ok')).toHaveText('兩版沒有差異（5 個料號）。');
  await expect(tab(rsi)).toHaveText('版本比對');
  const [name, buffer] = badFiles().find(([n]) => n === 'locked.xls');
  await rsi.locator('.cmp-bar input[type=file]').setInputFiles({ name, mimeType: 'application/vnd.ms-excel', buffer });
  await expect(rsi.locator('.cmp .drop-err')).toHaveText('這個 .xls 有密碼保護。請在 Excel 移除密碼後再開啟。');
  await expect(rsi.locator('.cmp-files')).toHaveText('舊版checks.xlsx→新版checks.xlsx');
  await rsi.getByRole('button', { name: '結束比對' }).click();
  await expect(rsi.locator('.cmp-empty')).toBeVisible();
  expect(errors).toEqual([]);
});

test('RBC: the change list is copied, and the conversion info names the compare', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await compare(rsi);
  await rsi.getByRole('button', { name: '複製變更清單' }).click();
  await expect(rsi.locator('.toast')).toContainText('已複製 6 項變更，可貼到 Excel、Word 或郵件。');
  const clip = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    return { text: await (await item.getType('text/plain')).text(), html: await (await item.getType('text/html')).text() };
  });
  expect(clip.text.split('\n').map(l => l.split('\t'))).toEqual([
    ['BOM 變更：checks-old.xls → checks.xlsx'],
    ['變更', 'part_number', 'Component_Type', '舊數量', '新數量', '舊 Specifications', '新 Specifications', '增加的位置', '移除的位置'],
    ['新增', '18.IND00100.0A1', 'Inductor', '', '2', '', '10uH/XAL4030-103', 'L1~L2', ''],
    ['移除', '28.47206.0K1', 'Capacitor', '2', '', '47nF/X7R/0402/50V/GRM155R71H473KA01D', '', '', 'C30, C31'],
    ['變更（位置）', '28.10404.0K1', 'Capacitor', '7', '7', '0.1uF/X7R/0402/16V/GRM155R71C104KA88D | 0.1UF/X7R/0402/16 V/GRM155R71C104KA88D', '0.1uF/X7R/0402/16V/GRM155R71C104KA88D | 0.1UF/X7R/0402/16 V/GRM155R71C104KA88D', 'C4', 'C9'],
    ['變更（數量、位置）', '28.22606.0M1', 'Capacitor', '1', '2', '22µF/X5R/0805/25/CL21A226MAQNNNE', '22µF/X5R/0805/25/CL21A226MAQNNNE', 'C21', ''],
    ['變更（數量、位置）', '33.10002.0F1', 'Resistor', '4', '3', '10K/0402/1/16W/RC0402FR-0710KL', '10K/0402/1/16W/RC0402FR-0710KL', '', 'R4'],
    ['變更（規格）', '40.DIO00001.001', 'Schottky Diode', '1', '1', 'BAT54C/SOT-23/30V', 'BAT54/SOT-23/30V', '', ''],
  ]);
  expect(clip.html).toContain('<th style="border:1px solid #A6A6A6;padding:3px 8px;font:11pt Calibri,sans-serif;background:#2F5496;color:#fff">變更</th>');
  const info = infoSheet((await download(page, rsi)).buf);
  expect(Object.values(info.rows).find(l => l[0] === '版本比對')).toEqual(['版本比對', 'checks-old.xls → checks.xlsx：新增 1、移除 1、數量變更 2、規格變更 1、位置變更 1']);
  expect(errors).toEqual([]);
});
