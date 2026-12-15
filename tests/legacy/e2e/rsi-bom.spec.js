// module: tools:bom — RSI BOM Converter characterization (v2-fix RB0).
// Locks what the converter does today before it is rebuilt (RB1–RB3): synthetic BOMs in
// tests/legacy/fixtures/rsi-bom/ (made by make.py) go through the tool, and the downloaded workbook
// (every RSI_BOM cell with its rich-text runs and style, column widths, row heights, the other sheets),
// the rows the tool shows, its notes and the check against Sheet2 must match the golden JSON next to them.
// The golden files were captured from the original bundle (vendor/rsi-bom); the rebuilt tool must give the
// same results unless a change is intended and recorded in CHANGELOG-V2.md.
// Refresh them only on purpose: RSI_GOLDEN_UPDATE=1 npx playwright test -c playwright.legacy.config.js tests/legacy/e2e/rsi-bom.spec.js --workers=1 --trace off
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { openIndex, engine } from './helpers.js';
import { cellText } from './xlsx-read.js';
import { DIR, UPDATE, screen, checkTab, workbook, golden, readGolden, badFiles, RULE_SCENARIOS, STORE_KEY, storedRules } from './rsi-bom-shared.js';

const TITLE = 'RSI BOM Converter';

async function openRsi(page, { stored } = {}) {
  const { app, errors } = await openIndex(page);
  if (stored) await engine(page).evaluate(([k, v]) => localStorage.setItem(k, v), [STORE_KEY, JSON.stringify(stored)]);
  await app.getByRole('button', { name: /^RSI BOM Converter/ }).first().click();
  const rsi = app.frameLocator(`iframe.af2-tool-frame[title="${TITLE}"]`);
  await expect(rsi.locator('body')).toContainText('把 BOM 轉成 RSI 格式', { timeout: 15000 });
  return { app, rsi, errors };
}

async function load(rsi, file) {
  await rsi.locator('input[type=file][accept^=".xlsx"]').first().setInputFiles(path.join(DIR, file));
  await expect(rsi.getByRole('button', { name: '下載 RSI Excel' })).toBeEnabled();
  await expect(rsi.locator('.tbl tbody tr').first()).toBeVisible();
}

async function download(page, rsi) {
  const [dl] = await Promise.all([page.waitForEvent('download'), rsi.getByRole('button', { name: '下載 RSI Excel' }).click()]);
  const file = await dl.path();
  return { name: dl.suggestedFilename(), buf: fs.readFileSync(file) };
}

for (const file of ['basic.xlsx', 'basic.xls', 'variants.xlsx', 'variants.xls', 'html-table.xls', 'xml2003.xls']) {
  test(`${file}: conversion matches the golden output`, async ({ page }) => {
    const { rsi, errors } = await openRsi(page);
    await load(rsi, file);
    const ui = await screen(rsi);
    // Sheet2 holds a hand-made RSI table: the tool checks its specifications against the conversion
    if (/variants|xml2003/.test(file)) ui.check = await checkTab(rsi);
    const out = await download(page, rsi);
    golden(file, { file: out.name, ui, ...workbook(out.buf) });
    expect(errors).toEqual([]);
  });
}

// The .xls copies hold plain values, so they must convert exactly like the .xlsx copies, except for one cell:
// QUIRK (RB0): variants.xlsx's 10K row has a formula with no cached result (files written by other programs
// look like that; Excel always saves the result). The original reads data rows from the cached value only,
// so that row's Value is empty and its Specifications lose "10K". The 0.1uF row's formula has a cached value
// and converts normally.
test('the .xls and .xlsx copies of a BOM give the same RSI_BOM', () => {
  const cut = s => s.replace(/^10K\//, '');
  for (const name of ['basic', 'variants']) {
    const a = readGolden(name + '.xlsx'), b = readGolden(name + '.xls');
    if (name === 'variants') {
      const row = b.ui.rows.findIndex(r => r[5] === '33.10002.0F1');
      expect(a.ui.rows[row][3]).toBe(cut(b.ui.rows[row][3])); // QUIRK
      b.ui.rows[row][3] = cut(b.ui.rows[row][3]);
      const cell = 'E' + (9 + row); // rows with a part number start at sheet row 9
      expect(cellText(a.rsi.cells[cell])).toBe(cut(cellText(b.rsi.cells[cell])));
      b.rsi.cells[cell] = a.rsi.cells[cell];
      b.rsi.rows = a.rsi.rows; // row heights follow the length of the specifications
    }
    expect(b.ui.rows).toEqual(a.ui.rows);
    expect(b.rsi).toEqual(a.rsi);
  }
});

test('project name and Function cells are written to RSI_BOM', async ({ page }) => {
  const { rsi, errors } = await openRsi(page);
  await load(rsi, 'basic.xlsx');
  await rsi.getByLabel('Project Name').fill('Demo Board');
  await rsi.getByLabel('Function 28.10404.0K1').fill('Decoupling');
  await rsi.getByLabel('Function 33.10002.0F1').fill('Pull-up');
  const out = await download(page, rsi);
  golden('basic-edited', { file: out.name, ui: await screen(rsi), rsi: workbook(out.buf).rsi });
  expect(errors).toEqual([]);
});

test('with no part-number column every row is treated as having no part number', async ({ page }) => {
  const { rsi, errors } = await openRsi(page);
  await load(rsi, 'basic.xlsx');
  await rsi.locator('.src label', { hasText: '料號欄位' }).locator('select').selectOption('');
  const out = await download(page, rsi);
  golden('basic-no-pn', { file: out.name, ui: await screen(rsi), rsi: workbook(out.buf).rsi });
  expect(errors).toEqual([]);
});

test('the default rules export as BOM_rules.json', async ({ page }) => {
  const { rsi, errors } = await openRsi(page);
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), rsi.getByRole('button', { name: '匯出規則' }).click()]);
  expect(dl.suggestedFilename()).toBe('BOM_rules.json');
  const file = path.join(DIR, 'golden', 'rules-default.json');
  const rules = fs.readFileSync(await dl.path(), 'utf8');
  if (UPDATE) fs.writeFileSync(file, rules.endsWith('\n') ? rules : rules + '\n');
  // RBA1: the rebuilt page also writes `meta` beside `config` (earlier versions ignore it); the rest is the original's
  else { const { meta, ...json } = JSON.parse(rules); expect(json).toEqual(JSON.parse(fs.readFileSync(file, 'utf8'))); expect(meta).toEqual({ name: '', version: '', date: '', notes: '' }); }
  expect(errors).toEqual([]);
});

// Files it cannot read: the message on the start screen, and at the top once a BOM is open (the BOM stays)
test('unreadable files show their message', async ({ page }) => {
  const { rsi, errors } = await openRsi(page);
  const input = rsi.locator('input[type=file][accept^=".xlsx"]').first(), messages = {};
  let prev = '';
  for (const [name, buffer] of badFiles()) {
    await input.setInputFiles({ name, mimeType: 'application/octet-stream', buffer });
    // the file is read after the input changes: wait for this file's message (each differs from the one before)
    await expect.poll(() => rsi.locator('.drop-err').textContent().catch(() => '')).not.toBe(prev);
    messages[name] = prev = (await rsi.locator('.drop-err').textContent()).trim();
  }
  await load(rsi, 'basic.xlsx');
  await input.setInputFiles({ name: 'locked.xls', mimeType: 'application/octet-stream', buffer: badFiles().find(f => f[0] === 'locked.xls')[1] });
  await expect(rsi.locator('.work > .drop-err')).toBeVisible();
  messages['locked.xls, with a BOM open'] = (await rsi.locator('.work > .drop-err').textContent()).trim();
  messages['the open BOM stays'] = (await rsi.locator('.fname').textContent()) + ' · ' + (await rsi.locator('.tbl tbody tr').count()) + ' rows';
  golden('errors', messages);
  expect(errors).toEqual([]);
});

// Editing the rules: the type popover, the rules panel, importing a rules file, rules saved by an earlier version
for (const [name, run] of Object.entries(RULE_SCENARIOS)) {
  test(`rules: ${name}`, async ({ page }) => {
    const { rsi, errors } = await openRsi(page, { stored: name === 'stored' ? storedRules() : undefined });
    golden('rules-' + name, await run(page, rsi, file => load(rsi, file)));
    expect(errors).toEqual([]);
  });
}

// RB3 (behavior change): inside the App the original's Copy table always said the browser blocked copying (the tool's
// frame was not allowed the clipboard); the rebuilt page gets the clipboard (55a-tool-pages.js) and copies the rows.
// Esc closes the rules panel first, then the tool (as the original).
test('Copy table works inside the App, and Esc closes the rules before the tool', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { app, rsi, errors } = await openRsi(page);
  await load(rsi, 'basic.xlsx');
  await rsi.getByRole('button', { name: '複製表格' }).click();
  await expect(app.getByText(/已複製 \d+ 列/)).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text.split('\n')[0]).toBe('Function\tComponent_Type\tSpecifications\tvendor\tpart_number\t# of parts');
  expect(text).toContain('28.10404.0K1');
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  await expect(rsi.locator('.rules')).toBeVisible();
  await rsi.locator('.rules').getByRole('button').first().focus();
  await expect(rsi.locator('.rules').getByRole('button').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(rsi.locator('.rules')).toHaveCount(0);
  await expect(app.locator(`iframe.af2-tool-frame[title="${TITLE}"]`)).toBeVisible();
  await rsi.locator('body').press('Escape');
  await expect(app.locator('.af2-tool-scrim:not([hidden])')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// RBD: the output-format dialog is modal; inside the App, Esc closes it and leaves the tool open
test('Esc closes the output-format dialog before the tool', async ({ page }) => {
  const { app, rsi, errors } = await openRsi(page);
  await load(rsi, 'basic.xlsx');
  await rsi.getByRole('button', { name: '管理格式' }).click();
  await expect(rsi.locator('dialog.fmtdlg')).toBeVisible();
  await expect(rsi.locator('dialog.fmtdlg .fmt-item[aria-checked=true]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(rsi.locator('dialog.fmtdlg')).toHaveCount(0);
  await expect(rsi.getByRole('button', { name: '管理格式' })).toBeFocused();
  await expect(app.locator(`iframe.af2-tool-frame[title="${TITLE}"]`)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(app.locator('.af2-tool-scrim:not([hidden])')).toHaveCount(0);
  expect(errors).toEqual([]);
});
