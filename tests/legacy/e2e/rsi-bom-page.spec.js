// module: tools:bom — the rebuilt RSI BOM Converter page (legacy/tools/rsi-bom.html, v2-fix RB1–RB3), opened on its
// own, must show what the original shows for the same files: the golden files in tests/legacy/fixtures/rsi-bom/golden
// were captured from the original by rsi-bom.spec.js.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIR, screen, checkTab, workbook, readGolden, badFiles, RULE_SCENARIOS, STORE_KEY, storedRules, exportRules } from './rsi-bom-shared.js';

const PAGE = pathToFileURL(path.resolve('legacy/tools/rsi-bom.html')).href;
const FILES = ['basic.xlsx', 'basic.xls', 'variants.xlsx', 'variants.xls', 'html-table.xls', 'xml2003.xls'];

async function openPage(page, { stored } = {}) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(PAGE);
  if (stored) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [STORE_KEY, JSON.stringify(stored)]);
    await page.reload();
  }
  const rsi = page.locator('body');
  await expect(rsi).toContainText('把 BOM 轉成 RSI 格式');
  return { rsi: page, errors };
}
const fileInput = rsi => rsi.locator('input[type=file][accept^=".xlsx"]').first();
async function load(rsi, file) {
  await fileInput(rsi).setInputFiles(path.join(DIR, file));
  await expect(rsi.getByRole('button', { name: '下載 RSI Excel' })).toBeEnabled();
  await expect(rsi.locator('.tbl tbody tr').first()).toBeVisible();
}
async function download(page, rsi) {
  const [dl] = await Promise.all([page.waitForEvent('download'), rsi.getByRole('button', { name: '下載 RSI Excel' }).click()]);
  return { name: dl.suggestedFilename(), buf: fs.readFileSync(await dl.path()) };
}

for (const file of FILES) {
  test(`${file}: shows and downloads what the original does`, async ({ page }) => {
    const { rsi, errors } = await openPage(page);
    await load(rsi, file);
    const ui = await screen(rsi);
    if (/variants|xml2003/.test(file)) ui.check = await checkTab(rsi);
    const out = await download(page, rsi);
    expect({ file: out.name, ui, ...workbook(out.buf) }).toEqual(readGolden(file));
    expect(errors).toEqual([]);
  });
}

test('Function cells and a cleared part-number column', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  await rsi.getByLabel('Project Name').fill('Demo Board');
  await rsi.getByLabel('Function 28.10404.0K1').fill('Decoupling');
  await rsi.getByLabel('Function 33.10002.0F1').fill('Pull-up');
  let out = await download(page, rsi);
  expect({ file: out.name, ui: await screen(rsi), rsi: workbook(out.buf).rsi }).toEqual(readGolden('basic-edited'));
  await load(rsi, 'basic.xlsx'); // opening a file starts over: Function cells are cleared
  await expect(rsi.getByLabel('Function 28.10404.0K1')).toHaveValue('');
  await rsi.locator('.src label', { hasText: '料號欄位' }).locator('select').selectOption('');
  out = await download(page, rsi);
  expect({ file: out.name, ui: await screen(rsi), rsi: workbook(out.buf).rsi }).toEqual(readGolden('basic-no-pn'));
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

// RB2: editing the rules gives what the original gives (same steps, rsi-bom-shared.js RULE_SCENARIOS)
for (const [name, run] of Object.entries(RULE_SCENARIOS)) {
  test(`rules: ${name}`, async ({ page }) => {
    const { rsi, errors } = await openPage(page, { stored: name === 'stored' ? storedRules() : undefined });
    const got = await run(page, rsi, file => load(rsi, file)), want = readGolden('rules-' + name);
    expect(got).toEqual(want);
    expect(errors).toEqual([]);
  });
}

test('rules: the defaults export as the original exports them, and edits are kept in this browser', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  const out = await exportRules(page, rsi);
  expect(out.name).toBe('BOM_rules.json');
  expect(out.json).toEqual(readGolden('rules-default'));
  await rsi.locator('.rrow[data-prefix="38"] .typ').fill('Ferrite Bead');
  await page.reload();
  expect(JSON.parse(await page.evaluate(k => localStorage.getItem(k), STORE_KEY)).rules.find(r => r.prefix === '38').type).toBe('Ferrite Bead');
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  await expect(rsi.locator('.rrow[data-prefix="38"] .typ')).toHaveValue('Ferrite Bead');
  expect(errors).toEqual([]);
});

test('rules: typing in the panel keeps the focus and the caret', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  const typ = rsi.locator('.rrow[data-prefix="28"] .typ');
  await typ.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' (MLCC)');
  await page.keyboard.press('Home');
  await page.keyboard.type('X ');
  await expect(rsi.locator('.rrow[data-prefix="28"] .typ')).toHaveValue('X Capacitor (MLCC)');
  await expect(rsi.locator('.rrow[data-prefix="28"] .typ')).toBeFocused();
  await expect(rsi.locator('.tbl tbody tr').filter({ hasText: '28.10404.0K1' }).locator('.type-btn')).toHaveText('X Capacitor (MLCC)');
  expect(errors).toEqual([]);
});

test('the redrawn results keep the original layout (no stray text, gaps between the parts)', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  const work = await rsi.locator('.work').evaluate(w => ({
    text: [...w.querySelectorAll('*')].flatMap(e => [...e.childNodes]).concat([...w.childNodes]).filter(n => n.nodeType === 3 && n.textContent.trim() === 'null').length,
    gap: (() => { const a = w.querySelector('.cards').getBoundingClientRect(), b = w.querySelector('.tabs').getBoundingClientRect(); return Math.round(b.top - a.bottom); })(),
  }));
  expect(work).toEqual({ text: 0, gap: 14 });
  expect(errors).toEqual([]);
});

// RB3: Copy table puts the rows (part numbers first, as in RSI_BOM) on the clipboard as text and as a formatted
// table for Excel / Word. The original only tried the async clipboard and said "blocked" inside the App's frame.
test('Copy table puts the rows on the clipboard as text and as a table', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  await rsi.getByRole('button', { name: '複製表格' }).click();
  await expect(rsi.locator('.toast')).toContainText('已複製');
  const clip = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    return { text: await (await item.getType('text/plain')).text(), html: await (await item.getType('text/html')).text() };
  });
  const lines = clip.text.split('\n').map(l => l.split('\t'));
  const want = readGolden('basic.xlsx');
  // the same header and rows, in the same order, as the downloaded RSI_BOM (columns C–H from row 8), without
  // its empty row and "--- Items without Part Number ---" separator row
  const cell = (r, c) => { const v = want.rsi.cells[String.fromCharCode(67 + c) + r]?.v; return Array.isArray(v) ? v.map(s => s.text).join('') : String(v ?? ''); };
  const sheet = Array.from({ length: lines.length + 2 }, (_, i) => [0, 1, 2, 3, 4, 5].map(c => cell(8 + i, c))).filter(r => r.some(Boolean) && !r[0].startsWith('---'));
  expect(lines).toEqual(sheet);
  expect(lines.length - 1).toBe(want.ui.rows.filter(r => r[0]).length); // the screen's numbered rows
  expect(clip.html).toMatch(/^<table style="border-collapse:collapse">/);
  expect(clip.html).toContain('color:#');
  expect(errors).toEqual([]);
});
