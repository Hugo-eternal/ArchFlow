// Shared by the RSI BOM Converter tests (v2-fix RB0–RB3): what the tool shows, the downloaded workbook as plain
// data, and the golden files in tests/legacy/fixtures/rsi-bom/golden (captured from the original bundle).
import { expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { readXlsx, cellText } from './xlsx-read.js';

export const DIR = 'tests/legacy/fixtures/rsi-bom';
export const UPDATE = !!process.env.RSI_GOLDEN_UPDATE;

const rowsOf = rsi => rsi.locator('.tbl tbody tr').evaluateAll(trs => trs.map(tr => [...tr.cells].map(td => td.querySelector('input')?.value ?? td.textContent.trim())));

/** What the tool shows: summary cards, notes, the result table and the by-category table. */
export async function screen(rsi) {
  const ui = await rsi.locator('.app').evaluate(app => ({
    summary: [...app.querySelectorAll('.cards .card')].map(c => `${c.querySelector('span')?.textContent}: ${c.querySelector('strong')?.textContent}`),
    notes: [...app.querySelectorAll('.info-line, .warn-line')].map(p => p.textContent.trim()),
    rows: [...app.querySelectorAll('.tbl tbody tr')].map(tr => [...tr.cells].map(td => td.querySelector('input')?.value ?? td.textContent.trim())),
  }));
  await rsi.getByRole('tab', { name: '分類統計' }).click();
  ui.group = await rowsOf(rsi);
  await rsi.getByRole('tab', { name: '轉換結果' }).click();
  await expect(rsi.locator('.tbl tbody tr').first()).toBeVisible();
  return ui;
}

/** The rows of the check against Sheet2. */
export async function checkTab(rsi) {
  await rsi.getByRole('tab', { name: /與Sheet2比對/ }).click();
  const rows = await rowsOf(rsi);
  await rsi.getByRole('tab', { name: '轉換結果' }).click();
  return rows;
}

/** The downloaded workbook as plain data; the conversion time is masked. */
export function workbook(buf) {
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
export function stringify(v, depth = 0) {
  if (depth >= 3 || v === null || typeof v !== 'object') return JSON.stringify(v);
  const pad = '  '.repeat(depth + 1), end = '  '.repeat(depth);
  const items = Array.isArray(v) ? v.map(x => pad + stringify(x, depth + 1)) : Object.entries(v).map(([k, x]) => `${pad}${JSON.stringify(k)}: ${stringify(x, depth + 1)}`);
  if (!items.length) return Array.isArray(v) ? '[]' : '{}';
  return Array.isArray(v) ? `[\n${items.join(',\n')}\n${end}]` : `{\n${items.join(',\n')}\n${end}}`;
}

export function golden(name, data) {
  const file = path.join(DIR, 'golden', name + '.json');
  if (UPDATE) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, stringify(data) + '\n');
    return;
  }
  expect(data).toEqual(JSON.parse(fs.readFileSync(file, 'utf8')));
}


export const readGolden = name => JSON.parse(fs.readFileSync(path.join(DIR, 'golden', name + '.json'), 'utf8'));

/** A copy of a compound file (.xls) with one stream renamed, e.g. Workbook → Book (Excel 95) or EncryptedPackage. */
export function renameStream(buf, from, to) {
  const out = Buffer.from(buf), name = Buffer.from(from + '\0', 'utf16le');
  const at = out.indexOf(name);
  if (at < 0 || at % 128 !== 0) throw new Error(`no ${from} entry`);
  out.fill(0, at, at + 64);
  out.write(to + '\0', at, 'utf16le');
  out.writeUInt16LE((to.length + 1) * 2, at + 64);
  return out;
}

/** Files the tool must refuse, each with the message it shows. */
export function badFiles() {
  const xls = fs.readFileSync(path.join(DIR, 'basic.xls'));
  return [
    ['notes.txt', Buffer.from('Qty,PN\n1,28.1\n')],
    ['broken.xlsx', Buffer.from('this is not a zip file')],
    ['broken.xls', Buffer.concat([Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]), Buffer.alloc(600)])],
    ['excel95.xls', renameStream(xls, 'Workbook', 'Book')],
    ['locked.xls', renameStream(xls, 'Workbook', 'EncryptedPackage')],
  ];
}
