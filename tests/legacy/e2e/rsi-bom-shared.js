// Shared by the RSI BOM Converter tests (v2-fix RB0–RB3): what the tool shows, the downloaded workbook as plain
// data, and the golden files in tests/legacy/fixtures/rsi-bom/golden (captured from the original bundle).
import { expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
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

/** The 轉換資訊 sheet the rebuilt page adds after RSI_BOM (RBA4; "Conversion Info" in English). */
export const INFO_SHEETS = ['轉換資訊', 'Conversion Info'];

/**
 * The downloaded workbook as plain data, as the original writes it; the conversion time is masked. The 轉換資訊 sheet
 * (RBA4) is not part of the original's output: it is left out here and read with infoSheet().
 */
export function workbook(buf) {
  const wb = readXlsx(buf);
  const out = { sheets: wb.sheets.filter(n => !INFO_SHEETS.includes(n)), rsi: null, other: {} };
  for (const name of out.sheets) {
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

/** The 轉換資訊 sheet: its rows as text (columns A–E, empty cells at the end dropped), merges and the sheet order. */
export function infoSheet(buf) {
  const wb = readXlsx(buf), name = wb.sheets.find(n => INFO_SHEETS.includes(n));
  if (!name) return null;
  const sh = wb.sheet(name), rows = new Map();
  for (const [a, c] of Object.entries(sh.cells)) {
    const m = /^([A-Z]+)(\d+)$/.exec(a), r = Number(m[2]), col = m[1].charCodeAt(0) - 65;
    if (!rows.has(r)) rows.set(r, []);
    rows.get(r)[col] = cellText(c);
  }
  const lines = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([r, cs]) => { const l = Array.from({ length: cs.length }, (_, i) => cs[i] ?? ''); while (l.length && !l[l.length - 1]) l.pop(); return [r, l]; }).filter(([, l]) => l.length);
  return { name, sheets: wb.sheets, rows: Object.fromEntries(lines), merges: sh.merges, cells: sh.cells };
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

// ── rule editing (RB2): the same steps on the original and on the rebuilt page ─────────────────
export const STORE_KEY = 'archflow-rsi-demo-v1';

/** Change a type with the popover on the result row from BOM row `src`. */
async function retype(rsi, src, type, { prefix, all } = {}) {
  const row = rsi.locator('.tbl tbody tr').filter({ has: rsi.locator('td.c-src', { hasText: new RegExp(`^${src}$`) }) });
  await row.locator('.type-btn').click();
  const pop = rsi.locator('.typepop');
  await expect(pop.getByLabel('Component_Type')).toBeFocused();
  if (prefix !== undefined) await pop.locator('.tp-row', { hasText: '料號開頭' }).locator('input').fill(prefix);
  await pop.getByLabel('Component_Type').fill(type);
  if (all) await pop.locator('.tp-check input').check();
  await pop.locator('.tp-acts .btn.primary').click();
  await expect(pop).toHaveCount(0);
}

/**
 * Exported rules (the 匯出規則 button; the rules panel must be open). `json` is the part the original writes
 * ({ app, version, config }), compared with its golden files; `extra` holds what the rebuilt page adds beside it from
 * RBA on (meta: name, version, date, notes), which earlier versions ignore when they import the file.
 */
export async function exportRules(page, rsi) {
  const [dl] = await Promise.all([page.waitForEvent('download'), rsi.getByRole('button', { name: '匯出規則' }).click()]);
  const { app, version, config, ...extra } = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  return { name: dl.suggestedFilename(), json: { app, version, config }, extra };
}

/** A rules file as another person would share it: the defaults with their own changes. */
export function customRules() {
  const cfg = readGolden('rules-default').config;
  cfg.rules.unshift({ prefix: '99', type: 'Mechanical', spec_fields: ['Maker_Part_Number', 'Value'], separator: ' | ', skip_empty: false, vendor_field: 'Maker' });
  cfg.rules.find(r => r.prefix === '33').separator = ' ';
  cfg.transforms.push({ field: 'Rate_Voltage', suffix: 'V' });
  cfg.mpnColor = '0070C0';
  cfg.typeFallback = true;
  return { app: 'ArchFlow RSI BOM Converter', version: 1, config: cfg };
}

/** Rules saved by an earlier version: lower-case key candidate and the old Connector format (both migrated on load). */
export function storedRules() {
  const cfg = readGolden('rules-default').config;
  cfg.keyCandidates = ['auo_part_number', 'Part_Number'];
  Object.assign(cfg.rules.find(r => r.prefix === '20'), { spec_fields: ['Value', 'Package'] });
  cfg.rules.find(r => r.prefix === '38').type = 'Ferrite Bead';
  return cfg;
}

const open = (rsi, key) => rsi.locator(`.rrow[data-prefix="${key}"]`);
async function panel(rsi) {
  const btn = rsi.getByRole('button', { name: '轉換規則' });
  if ((await btn.getAttribute('aria-pressed')) !== 'true') await btn.click();
  await expect(rsi.locator('aside.rules')).toBeVisible();
}

/**
 * Rule-editing scenarios: each loads a BOM, edits the rules the way a person would and returns what the tool shows
 * and the exported rules. `rsi` is the tool's frame (or the page); `load(file)` opens a test BOM.
 */
export const RULE_SCENARIOS = {
  async popover(page, rsi, load) {
    await load('basic.xlsx');
    await retype(rsi, 10, 'MLCC'); // a 28 part: every 28 part changes
    await retype(rsi, 20, 'Heatsink', { prefix: '99' }); // 99 has no rule yet: the popover creates one
    await retype(rsi, 17, 'Diode', { all: true }); // 40 takes its type from Part_Type; tick to use the rule's type for all
    await retype(rsi, 22, 'Hardware'); // a row without a part number: the no-part-number rule
    const ui = await screen(rsi);
    await panel(rsi);
    return { ui, rules: (await exportRules(page, rsi)).json };
  },
  async panel(page, rsi, load) {
    await load('basic.xlsx');
    await panel(rsi);
    await rsi.locator('.suggest .sg', { hasText: 'ab' }).click(); // a prefix in this file without a rule
    await expect(open(rsi, 'ab').locator('.typ')).toBeFocused();
    await page.keyboard.type('Misc');
    await open(rsi, '28').locator('.rrow-sum').click(); // edit how 28 builds Specifications
    await open(rsi, '28').getByRole('button', { name: '移除 Temperature_Characteristics' }).click();
    await open(rsi, '28').getByRole('button', { name: '往前' }).nth(2).click(); // Rate_Voltage before Package
    await open(rsi, '28').locator('.sep-in').fill(' / ');
    await open(rsi, '28').locator('select.add-f').selectOption('Tolerance');
    await rsi.locator('.rules .find').fill('Res'); // find: 33 and 34
    const found = await rsi.locator('.rules-list > .rrow').evaluateAll(rs => rs.map(r => r.dataset.prefix));
    await rsi.locator('.rules .find').fill('');
    await rsi.locator('.rules .fmt').getByRole('button', { name: '＋ 自動補單位' }).click(); // Rate_Voltage + V
    await rsi.locator('.rules .fmt .chk input').check(); // type from an empty field: use the rule's type
    const ui = await screen(rsi);
    const rules = (await exportRules(page, rsi)).json;
    await rsi.getByRole('button', { name: '恢復預設' }).click();
    const reset = (await exportRules(page, rsi)).json;
    return { found, ui, rules, resetMatchesDefault: JSON.stringify(reset) === JSON.stringify(readGolden('rules-default')) };
  },
  async imported(page, rsi, load) {
    await panel(rsi);
    await rsi.locator('.rules-foot input[type=file]').setInputFiles({ name: 'team_rules.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(customRules())) });
    await load('basic.xlsx');
    const ui = await screen(rsi);
    const mpn = await rsi.locator('.c-spec b').first().evaluate(b => getComputedStyle(b).color);
    return { ui, mpn, rules: (await exportRules(page, rsi)).json };
  },
  async stored(page, rsi, load) {
    await load('basic.xlsx');
    const ui = await screen(rsi);
    await panel(rsi);
    return { ui, rules: (await exportRules(page, rsi)).json };
  },
};

// ── the rebuilt page opened on its own (rsi-bom-page.spec.js, rsi-bom-manage.spec.js) ──
export const PAGE = pathToFileURL(path.resolve('legacy/tools/rsi-bom.html')).href;
/** Opens legacy/tools/rsi-bom.html; `stored` = rules saved by an earlier version, `storage` = more localStorage. */
export async function openPage(page, { stored, storage = {} } = {}) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(PAGE);
  const items = { ...(stored ? { [STORE_KEY]: stored } : {}), ...storage };
  if (Object.keys(items).length) {
    await page.evaluate(items => { for (const [k, v] of Object.entries(items)) localStorage.setItem(k, JSON.stringify(v)); }, items);
    await page.reload();
  }
  await expect(page.locator('body')).toContainText('把 BOM 轉成 RSI 格式');
  return { rsi: page, errors };
}
export const fileInput = rsi => rsi.locator('input[type=file][accept^=".xlsx"]').first();
export async function load(rsi, file) {
  await fileInput(rsi).setInputFiles(path.join(DIR, file));
  await expect(rsi.getByRole('button', { name: '下載 RSI Excel' })).toBeEnabled();
  await expect(rsi.locator('.tbl tbody tr').first()).toBeVisible();
}
export async function download(page, rsi) {
  const [dl] = await Promise.all([page.waitForEvent('download'), rsi.getByRole('button', { name: '下載 RSI Excel' }).click()]);
  return { name: dl.suggestedFilename(), buf: fs.readFileSync(await dl.path()) };
}
