// module: tools:bom — the rebuilt RSI BOM Converter page (legacy/tools/rsi-bom.html, v2-fix RB1–RB3), opened on its
// own, must show what the original shows for the same files: the golden files in tests/legacy/fixtures/rsi-bom/golden
// were captured from the original by rsi-bom.spec.js.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIR, screen, readGolden, badFiles } from './rsi-bom-shared.js';

const PAGE = pathToFileURL(path.resolve('legacy/tools/rsi-bom.html')).href;
const FILES = ['basic.xlsx', 'basic.xls', 'variants.xlsx', 'variants.xls', 'html-table.xls', 'xml2003.xls'];

async function openPage(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(PAGE);
  const rsi = page.locator('body');
  await expect(rsi).toContainText('把 BOM 轉成 RSI 格式');
  return { rsi: page, errors };
}
const fileInput = rsi => rsi.locator('input[type=file][accept^=".xlsx"]').first();
async function load(rsi, file) {
  await fileInput(rsi).setInputFiles(path.join(DIR, file));
  await expect(rsi.locator('.tbl tbody tr').first()).toBeVisible();
}
// the check against Sheet2 comes with the download (RB3)
const withoutCheck = ui => ({ ...ui, summary: ui.summary.filter(s => !s.startsWith('與')) });

for (const file of FILES) {
  test(`${file}: shows what the original shows`, async ({ page }) => {
    const { rsi, errors } = await openPage(page);
    await load(rsi, file);
    const want = readGolden(file).ui;
    delete want.check;
    expect(withoutCheck(await screen(rsi))).toEqual(withoutCheck(want));
    expect(errors).toEqual([]);
  });
}

test('Function cells and a cleared part-number column', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  await rsi.getByLabel('Project Name').fill('Demo Board');
  await rsi.getByLabel('Function 28.10404.0K1').fill('Decoupling');
  await rsi.getByLabel('Function 33.10002.0F1').fill('Pull-up');
  expect(withoutCheck(await screen(rsi))).toEqual(withoutCheck(readGolden('basic-edited').ui));
  await load(rsi, 'basic.xlsx'); // opening a file starts over: Function cells are cleared
  await expect(rsi.getByLabel('Function 28.10404.0K1')).toHaveValue('');
  await rsi.locator('.src label', { hasText: '料號欄位' }).locator('select').selectOption('');
  expect(withoutCheck(await screen(rsi))).toEqual(withoutCheck(readGolden('basic-no-pn').ui));
  expect(errors).toEqual([]);
});

test('the sheet and header row can be changed by hand', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'variants.xlsx');
  const sheet = rsi.locator('.src label', { hasText: '來源工作表' }).locator('select');
  const header = rsi.locator('.src label', { hasText: '標題列' }).locator('input');
  await expect(sheet).toHaveValue('工作表1');
  await expect(header).toHaveValue('3');
  await sheet.selectOption('Notes');
  await expect(rsi.locator('.warn-line').first()).toContainText('找不到');
  await sheet.selectOption('工作表1');
  await header.fill('2');
  await expect(rsi.locator('.warn-line').first()).toContainText('在第 2 列找不到 AUO_Part_Number 或 Part_Number');
  await header.fill('3');
  await expect(rsi.locator('.cards .card').first()).toContainText('16');
  expect(errors).toEqual([]);
});

test('unreadable files show the original messages', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  const want = readGolden('errors'), got = {};
  for (const [name, buffer] of badFiles()) {
    await fileInput(rsi).setInputFiles({ name, mimeType: 'application/octet-stream', buffer });
    got[name] = (await rsi.locator('.drop-err').textContent()).trim();
  }
  await load(rsi, 'basic.xlsx');
  await fileInput(rsi).setInputFiles({ name: 'locked.xls', mimeType: 'application/octet-stream', buffer: badFiles().find(f => f[0] === 'locked.xls')[1] });
  await expect(rsi.locator('.work > .drop-err')).toBeVisible();
  got['locked.xls, with a BOM open'] = (await rsi.locator('.work > .drop-err').textContent()).trim();
  got['the open BOM stays'] = (await rsi.locator('.fname').textContent()) + ' · ' + (await rsi.locator('.tbl tbody tr').count()) + ' rows';
  expect(got).toEqual(want);
  expect(errors).toEqual([]);
});
