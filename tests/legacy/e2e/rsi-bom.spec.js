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
import { openIndex } from './helpers.js';
import { readXlsx, cellText } from './xlsx-read.js';

const DIR = 'tests/legacy/fixtures/rsi-bom';
const UPDATE = !!process.env.RSI_GOLDEN_UPDATE;
const TITLE = 'RSI BOM Converter';

async function openRsi(page) {
  const { app, errors } = await openIndex(page);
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

/** What the tool shows: summary cards, notes, and the result table. */
async function screen(rsi) {
  return rsi.locator('.app').evaluate(app => ({
    summary: [...app.querySelectorAll('.cards .card')].map(c => `${c.querySelector('span')?.textContent}: ${c.querySelector('strong')?.textContent}`),
    notes: [...app.querySelectorAll('.info-line, .warn-line')].map(p => p.textContent.trim()),
    rows: [...app.querySelectorAll('.tbl tbody tr')].map(tr => [...tr.cells].map(td => td.querySelector('input')?.value ?? td.textContent.trim())),
  }));
}

/** The downloaded workbook as plain data; the conversion time is masked. */
function workbook(buf) {
  const wb = readXlsx(buf);
  const out = { sheets: wb.sheets, rsi: null, other: {} };
  for (const name of wb.sheets) {
    const sh = wb.sheet(name);
    if (name === 'RSI_BOM') {
      for (const c of Object.values(sh.cells)) {
        if (typeof c.v === 'string') c.v = c.v.replace(/Conversion Time: \d{4}-\d\d-\d\d \d\d:\d\d:\d\d/, 'Conversion Time: <time>');
      }
      out.rsi = sh;
    } else {
      out.other[name] = Object.fromEntries(Object.entries(sh.cells).filter(([, c]) => c.v !== undefined || c.f !== undefined)
        .map(([a, c]) => [a, c.f !== undefined ? `=${c.f}${c.v !== undefined && c.v !== '' ? ' → ' + cellText(c) : ''}` : cellText(c)]));
    }
  }
  return out;
}

// JSON with one cell / one row per line, so a golden diff points at the cell that changed.
function stringify(v, depth = 0) {
  if (depth >= 3 || v === null || typeof v !== 'object') return JSON.stringify(v);
  const pad = '  '.repeat(depth + 1), end = '  '.repeat(depth);
  const items = Array.isArray(v) ? v.map(x => pad + stringify(x, depth + 1)) : Object.entries(v).map(([k, x]) => `${pad}${JSON.stringify(k)}: ${stringify(x, depth + 1)}`);
  if (!items.length) return Array.isArray(v) ? '[]' : '{}';
  return Array.isArray(v) ? `[\n${items.join(',\n')}\n${end}]` : `{\n${items.join(',\n')}\n${end}}`;
}

function golden(name, data) {
  const file = path.join(DIR, 'golden', name + '.json');
  if (UPDATE) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, stringify(data) + '\n');
    return;
  }
  expect(data).toEqual(JSON.parse(fs.readFileSync(file, 'utf8')));
}

for (const file of ['basic.xlsx', 'basic.xls', 'variants.xlsx', 'variants.xls']) {
  test(`${file}: conversion matches the golden output`, async ({ page }) => {
    const { rsi, errors } = await openRsi(page);
    await load(rsi, file);
    const ui = await screen(rsi);
    if (file.startsWith('variants')) {
      // Sheet2 holds a hand-made RSI table: the tool checks its specifications against the conversion
      const tab = rsi.getByRole('tab', { name: /與Sheet2比對/ });
      await tab.click();
      ui.check = await rsi.locator('.tbl tbody tr').evaluateAll(trs => trs.map(tr => [...tr.cells].map(td => td.textContent.trim())));
    }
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
  const read = n => JSON.parse(fs.readFileSync(path.join(DIR, 'golden', n + '.json'), 'utf8'));
  const cut = s => s.replace(/^10K\//, '');
  for (const name of ['basic', 'variants']) {
    const a = read(name + '.xlsx'), b = read(name + '.xls');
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
  else expect(JSON.parse(rules)).toEqual(JSON.parse(fs.readFileSync(file, 'utf8')));
  expect(errors).toEqual([]);
});
