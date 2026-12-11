// module: tools:bom — managing the RSI BOM Converter's rules (v2-fix RBA): everyone keeps adjusting their own rules;
// the rules file says what it is (RBA1). Runs the rebuilt page on its own (legacy/tools/rsi-bom.html).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { openPage, exportRules, readGolden, customRules, load, download, infoSheet, workbook, fileInput, DIR } from './rsi-bom-shared.js';

const INFO_KEY = 'archflow-rsi-info-v1';
const today = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD, local time as the page writes it
async function panel(rsi) {
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  await expect(rsi.locator('aside.rules')).toBeVisible();
}
const importFile = (rsi, json, name = 'rules.json') => rsi.locator('.rules-foot input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) });

test('RBA1: name, version and notes go into the rules file and stay in this browser', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await panel(rsi);
  const info = rsi.locator('.rinfo');
  await expect(info.locator('.rinfo-sum')).toHaveText('未命名的規則內建預設');
  await info.getByRole('button', { name: '規則檔資訊' }).click();
  // an ASCII name: this headless Chromium names any download with other characters "download" (about:blank too)
  await info.getByLabel('名稱').fill('RSI rules');
  await info.getByLabel('版本').fill('1.2');
  await info.getByLabel('說明').fill('加上 99 機構件');
  await expect(info.getByLabel('說明')).toBeFocused(); // the panel is redrawn while typing
  await expect(info.locator('.rinfo-sum')).toHaveText(`RSI rulesv1.2修改於 ${today()}`);
  const out = await exportRules(page, rsi);
  expect(out.name).toBe('RSI rules v1.2.json');
  expect(out.json).toEqual(readGolden('rules-default')); // the rules themselves are unchanged
  expect(out.extra).toEqual({ meta: { name: 'RSI rules', version: '1.2', date: today(), notes: '加上 99 機構件' } });
  expect(await page.evaluate(() => rulesFileName({ name: ' 規則/RSI ', version: '2' }))).toBe('規則_RSI v2.json');
  await page.reload();
  await panel(rsi);
  await expect(rsi.locator('.rinfo-sum')).toHaveText(`RSI rulesv1.2修改於 ${today()}`);
  await rsi.getByRole('button', { name: '恢復預設' }).click(); // the defaults have no name
  await expect(rsi.locator('.rinfo-sum')).toHaveText('未命名的規則內建預設');
  expect((await exportRules(page, rsi)).name).toBe('BOM_rules.json');
  expect(errors).toEqual([]);
});

test('RBA1: changing a rule updates the date', async ({ page }) => {
  const { rsi, errors } = await openPage(page, { storage: { [INFO_KEY]: { meta: { name: 'Team', version: '3', date: '2026-01-02', notes: '' } } } });
  await panel(rsi);
  await expect(rsi.locator('.rinfo-sum')).toHaveText('Teamv3修改於 2026-01-02');
  await rsi.locator('.rrow[data-prefix="38"] .typ').fill('Ferrite Bead');
  await expect(rsi.locator('.rinfo-sum')).toHaveText(`Teamv3修改於 ${today()}`);
  expect(errors).toEqual([]);
});

test('RBA1: importing a rules file brings its details; a file from an earlier version has none', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await panel(rsi);
  const meta = { name: 'Team rules', version: '3', date: '2026-11-30', notes: '共用' };
  await importFile(rsi, { ...customRules(), meta });
  await expect(rsi.locator('.toast')).toContainText('已匯入「Team rules v3」：9 條規則。');
  await expect(rsi.locator('.rinfo-sum')).toHaveText('Team rulesv3修改於 2026-11-30');
  expect((await exportRules(page, rsi)).extra).toEqual({ meta });
  await importFile(rsi, customRules());
  await expect(rsi.locator('.toast')).toContainText('已匯入 9 條規則。');
  await expect(rsi.locator('.rinfo-sum')).toHaveText('未命名的規則沒有修改日期');
  expect(errors).toEqual([]);
});

// Files go both ways: someone still on V2.19.0 (the original bundle, vendor/rsi-bom) imports a file the rebuilt page wrote
test('RBA1: a rules file with the new details still imports into the original', async ({ page }) => {
  const { rsi } = await openPage(page);
  await panel(rsi);
  await importFile(rsi, customRules());
  await rsi.locator('.rinfo').getByRole('button', { name: '規則檔資訊' }).click();
  await rsi.locator('.rinfo').getByLabel('名稱').fill('Team rules');
  const [dl] = await Promise.all([page.waitForEvent('download'), rsi.getByRole('button', { name: '匯出規則' }).click()]);
  const file = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  expect(file.meta.name).toBe('Team rules');
  file.samples = [{ pn: '28.10404.0K1', key: 'Part_Number', row: { Part_Number: '28.10404.0K1', Value: '0.1uF' }, want: { type: 'Capacitor', spec: '0.1uF', vendor: '' } }]; // RBA3

  const old = await page.context().newPage();
  const errors = [];
  old.on('pageerror', e => errors.push(e.message));
  await old.setContent(`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><style>${fs.readFileSync('vendor/rsi-bom/style.css', 'utf8')}</style></head><body><div id="root"></div><script>${fs.readFileSync('vendor/rsi-bom/bundle.js', 'utf8')}</script></body></html>`);
  await panel(old);
  await importFile(old, file);
  await expect(old.locator('.toast')).toContainText('已匯入 9 條規則');
  expect((await exportRules(old, old)).json.config).toEqual(file.config);
  expect(errors).toEqual([]);
});

// ── RBA2: a shared base rules file under each person's own rules ──
const BASE_KEY = 'archflow-rsi-base-v1';
/** A base rules file: the defaults with `change` applied. */
function baseFile(meta, change) {
  const config = readGolden('rules-default').config;
  change(config, prefix => config.rules.find(r => r.prefix === prefix));
  return { app: 'ArchFlow RSI BOM Converter', version: 1, config, meta };
}
const V1 = baseFile({ name: 'Team', version: '1', date: '2026-11-01', notes: '團隊規則\n第一版' }, (c, rule) => {
  rule('28').type = 'MLCC';
  rule('33').separator = ' ';
  rule('38').type = 'Bead-B';
  c.rules = c.rules.filter(r => r.prefix !== '34');
  c.rules.push({ prefix: '50', type: 'Crystal', spec_fields: ['Value', 'Package'], separator: '/', skip_empty: true, vendor_field: 'Maker' });
  c.mpnColor = '0070C0';
});
const V2 = baseFile({ name: 'Team', version: '2', date: '2026-12-01', notes: '' }, (c, rule) => {
  rule('28').type = 'Capacitor';
  rule('33').separator = ' ';
  rule('38').type = 'Bead-C';
  c.rules = c.rules.filter(r => r.prefix !== '34');
  c.rules.push({ prefix: '60', type: 'Oscillator', spec_fields: ['Value'], separator: '/', skip_empty: true, vendor_field: 'Maker' });
  c.mpnColor = '0070C0';
});
/** Someone's own rules before any base: the defaults, 38 renamed, a 99 rule added. */
function myRules() {
  const cfg = readGolden('rules-default').config;
  cfg.rules.find(r => r.prefix === '38').type = 'Ferrite Bead';
  cfg.rules.unshift({ prefix: '99', type: 'Mechanical', spec_fields: ['Maker_Part_Number'], separator: '/', skip_empty: true, vendor_field: 'Maker' });
  return cfg;
}
const loadBase = (rsi, json, name = 'team.json') => rsi.locator('.rbase input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) });
const rulesNow = async (page, rsi) => Object.fromEntries((await exportRules(page, rsi)).json.config.rules.map(r => [r.prefix, r.type + (r.separator === ' ' ? ' (space)' : '')]));
const diffList = rsi => rsi.locator('.rbase .dlist li').evaluateAll(lis => lis.map(li => li.innerText.replace(/\s*\n\s*/g, ' | ')));

test('RBA2: a base updates the rules you have not changed and keeps yours', async ({ page }) => {
  const { rsi, errors } = await openPage(page, { stored: myRules() });
  await panel(rsi);
  await expect(rsi.locator('.rbase')).toHaveText('沒有基準規則檔載入基準…');
  await loadBase(rsi, V1);
  // updated: 28, 33, 34 (gone), 50 (new), the MPN colour; kept: 38 and 99 are their own
  await expect(rsi.locator('.toast')).toContainText('已載入基準「Team v1」：更新你的規則 5 處，保留你改過的 2 處。');
  expect(await rulesNow(page, rsi)).toEqual({ 99: 'Mechanical', '02': 'ASIC', 18: 'Inductor', 20: 'Connector', 28: 'MLCC', 33: 'Resistor (space)', 38: 'Ferrite Bead', 40: 'Diode', 50: 'Crystal' });
  expect((await exportRules(page, rsi)).json.config.mpnColor).toBe('0070C0');
  await expect(rsi.locator('.rbase .rbase-sum')).toHaveText('基準Teamv12026-11-01');
  await expect(rsi.locator('.rbase .dcount')).toHaveText('與基準不同 2 處');
  await expect(rsi.locator('.rrow[data-prefix="99"] .dtag')).toHaveText('新增');
  await expect(rsi.locator('.rrow[data-prefix="38"] .dtag')).toHaveText('已改');
  await expect(rsi.locator('.rrow[data-prefix="28"] .dtag')).toHaveCount(0);
  await rsi.locator('.rbase .dcount').click();
  await expect(rsi.locator('.rbase .rbase-notes')).toHaveText('團隊規則\n第一版');
  expect(await diffList(rsi)).toEqual(['新增 | 99 → Mechanical | 你新增的規則，基準沒有 | 改回基準', '已改 | 38 → Ferrite Bead | 類型：Bead-B → Ferrite Bead | 改回基準']);
  await page.reload(); // the base stays in this browser
  await panel(rsi);
  await expect(rsi.locator('.rbase .dcount')).toHaveText('與基準不同 2 處');

  // a newer base: 28 and 38 change in the base, 50 is dropped, 60 is new; 38 is theirs, so it stays
  await loadBase(rsi, V2);
  await expect(rsi.locator('.toast')).toContainText('已載入基準「Team v2」：更新你的規則 3 處，保留你改過的 2 處。');
  expect(await rulesNow(page, rsi)).toEqual({ 99: 'Mechanical', '02': 'ASIC', 18: 'Inductor', 20: 'Connector', 28: 'Capacitor', 33: 'Resistor (space)', 38: 'Ferrite Bead', 40: 'Diode', 60: 'Oscillator' });
  expect(errors).toEqual([]);
});

test('RBA2: differences go back to the base one by one or all at once; the base can be removed', async ({ page }) => {
  const { rsi, errors } = await openPage(page, { stored: myRules() });
  await panel(rsi);
  await loadBase(rsi, V1);
  await rsi.locator('.rrow[data-prefix="18"] .exp').click();
  await rsi.locator('.rrow[data-prefix="18"]').getByRole('button', { name: '刪除規則' }).click();
  await rsi.locator('.rules .fmt .chk input').check(); // a setting
  await rsi.locator('.rbase .dcount').click();
  expect(await diffList(rsi)).toEqual([
    '新增 | 99 → Mechanical | 你新增的規則，基準沒有 | 改回基準',
    '已改 | 38 → Ferrite Bead | 類型：Bead-B → Ferrite Bead | 改回基準',
    '已刪 | 18 → Inductor | 基準有這條規則，你刪掉了 | 改回基準',
    '已改 | 「類型取自」空白時用規則的類型 | 否 → 是 | 改回基準',
  ]);
  await rsi.locator('.rbase .dlist li[data-key="rule:18"]').getByRole('button', { name: '改回基準' }).click(); // back in its place
  expect((await exportRules(page, rsi)).json.config.rules.map(r => r.prefix)).toEqual(['99', '02', '18', '20', '28', '33', '38', '40', '50']);
  await rsi.locator('.rrow[data-prefix="38"] .exp').click(); // from the rule itself
  await rsi.locator('.rrow[data-prefix="38"]').getByRole('button', { name: '改回基準' }).click();
  await expect(rsi.locator('.rrow[data-prefix="38"] .typ')).toHaveValue('Bead-B');
  await expect(rsi.locator('.rbase .dcount')).toHaveText('與基準不同 2 處');
  await rsi.getByRole('button', { name: '全部改回基準' }).click();
  await expect(rsi.locator('.rbase .dcount')).toHaveText('與基準相同');
  await expect(rsi.locator('.rbase')).toContainText('你的規則和基準完全相同。');
  expect((await exportRules(page, rsi)).json.config).toEqual(V1.config);
  // with a base, Reset goes back to the base instead of the defaults
  await expect(rsi.getByRole('button', { name: '恢復預設' })).toHaveCount(0);
  await rsi.locator('.rrow[data-prefix="02"] .typ').fill('IC');
  await rsi.getByRole('button', { name: '恢復基準' }).click();
  expect((await exportRules(page, rsi)).json.config).toEqual(V1.config);
  await rsi.getByRole('button', { name: '移除基準' }).click();
  await expect(rsi.locator('.toast')).toContainText('已移除基準「Team v1」，你的規則不變。');
  await expect(rsi.locator('.rbase')).toHaveText('沒有基準規則檔載入基準…');
  expect((await exportRules(page, rsi)).json.config).toEqual(V1.config);
  expect(await page.evaluate(k => localStorage.getItem(k), BASE_KEY)).toBeNull();
  await expect(rsi.getByRole('button', { name: '恢復預設' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('RBA2: a base from an earlier version (no details) and an unreadable base', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await panel(rsi);
  await loadBase(rsi, { not: 'rules' });
  await expect(rsi.locator('.toast')).toContainText('無法讀取規則檔。');
  await expect(rsi.locator('.rbase')).toHaveText('沒有基準規則檔載入基準…');
  const { meta, ...old } = V1; // as the original exports it
  await loadBase(rsi, old, 'team_rules.json');
  // from the defaults: 28, 33, 38, 34 (gone), 50 (new), the MPN colour
  await expect(rsi.locator('.toast')).toContainText('已載入基準「team_rules.json」：更新你的規則 6 處。');
  await expect(rsi.locator('.rbase .rbase-sum')).toHaveText('基準team_rules.json');
  await expect(rsi.locator('.rbase .dcount')).toHaveText('與基準相同');
  expect(errors).toEqual([]);
});

test('RBA2: merging a newer base, case by case', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  const got = await rsi.evaluate(() => {
    const { mergeBase } = window.__rsi;
    const r = (prefix, type) => ({ prefix, type, spec_fields: ['Value'], separator: '/', skip_empty: true, vendor_field: 'Maker' });
    const cfg = rules => ({ rules, fallback: r('', 'Other'), noPart: r('', 'Unclassified'), transforms: [], mpnColor: 'C00000', typeFallback: false });
    const prev = cfg([r('10', 'A'), r('11', 'B'), r('12', 'C'), r('13', 'D')]);
    const next = cfg([r('10', 'A2'), r('11', 'B2'), r('12', 'C'), r('14', 'E')]);
    next.mpnColor = '0070C0';
    // mine: 10 untouched, 11 renamed, 12 deleted, 13 untouched, 14 added by them too, 15 their own; colour theirs
    const mine = cfg([r('15', 'Mine'), r('10', 'A'), r('11', 'Bx'), r('13', 'D'), r('14', 'Mine14')]);
    mine.typeFallback = true;
    const out = mergeBase(prev, next, mine);
    return { rules: out.rules.map(x => `${x.prefix}:${x.type}`), mpnColor: out.mpnColor, typeFallback: out.typeFallback };
  });
  expect(got).toEqual({
    // 15 theirs; 13 dropped by the base and untouched → gone; 10 follows the base; 11 theirs; 12 they deleted → stays
    // deleted; 14 both added → theirs; settings: colour follows the base, their typeFallback stays
    rules: ['15:Mine', '10:A2', '11:Bx', '14:Mine14'],
    mpnColor: '0070C0', typeFallback: true,
  });
  expect(errors).toEqual([]);
});

// ── RBA3: rule tests ──
const testBar = rsi => rsi.locator('.rules .rtest');
const testList = rsi => rsi.locator('.rules .tlist li').evaluateAll(lis => lis.map(li => `${li.className}: ${li.querySelector('.tbody').innerText.replace(/\s*\n\s*/g, ' | ')}`));
async function addFromPopover(rsi, pn) {
  await rsi.locator('.tbl tbody tr').filter({ hasText: pn }).locator('.type-btn').click();
  await rsi.locator('.typepop').getByRole('button', { name: '加為規則範例' }).click();
  await expect(rsi.locator('.toast')).toContainText(`已把 ${pn} 加為規則範例`);
}

test('RBA3: rows kept as rule tests show at once which results a rule change alters', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  await addFromPopover(rsi, '28.10404.0K1');
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  await expect(testBar(rsi)).toHaveText('規則測試：1 個範例都符合查看');
  await rsi.locator('.rules .add-sample').selectOption({ label: '33.10002.0F1 · Resistor' }); // from the panel
  await expect(testBar(rsi)).toHaveText('規則測試：2 個範例都符合查看');
  expect(await testList(rsi)).toEqual(['ok: 28.10404.0K1 | Capacitor · 0.1uF/X7R/0402/16V/GRM155R71C104KA88D', 'ok: 33.10002.0F1 | Resistor · 10K/0402/1%/1/16W/RC0402FR-0710KL']);

  await rsi.locator('.rrow[data-prefix="28"] .typ').fill('MLCC'); // the line updates while typing
  await expect(testBar(rsi)).toHaveText('規則測試：1 個範例的結果變了查看');
  await expect(rsi.locator('.bar [data-act=rules] .tbadge')).toHaveText('1'); // also seen with the panel closed
  await rsi.locator('.rrow[data-prefix="33"] .exp').click();
  await rsi.locator('.rrow[data-prefix="33"] .sep-in').fill(' ');
  expect(await testList(rsi)).toEqual([
    'bad: 28.10404.0K1 | Component_Type：Capacitor → MLCC',
    'bad: 33.10002.0F1 | Specifications：10K/0402/1%/1/16W/RC0402FR-0710KL → 10K 0402 1% 1/16W RC0402FR-0710KL',
  ]);
  await rsi.locator('.rules .tlist li[data-pn="28.10404.0K1"]').getByRole('button', { name: '接受' }).click();
  await expect(testBar(rsi)).toHaveText('規則測試：1 個範例的結果變了查看');
  await rsi.getByRole('button', { name: '移除範例 33.10002.0F1' }).click();
  await expect(testBar(rsi)).toHaveText('規則測試：1 個範例都符合查看');
  await expect(rsi.locator('.bar [data-act=rules] .tbadge')).toHaveCount(0);

  await page.reload(); // kept in this browser, and checked without a BOM open
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  expect(await testList(rsi)).toEqual(['ok: 28.10404.0K1 | MLCC · 0.1uF/X7R/0402/16V/GRM155R71C104KA88D']);
  await rsi.getByRole('button', { name: '恢復預設' }).click(); // the tests stay and show what the reset does
  await expect(testBar(rsi)).toHaveText('規則測試：1 個範例的結果變了查看');
  // the popover takes a row out again
  await load(rsi, 'basic.xlsx');
  await rsi.locator('.tbl tbody tr').filter({ hasText: '28.10404.0K1' }).locator('.type-btn').click();
  await rsi.locator('.typepop').getByRole('button', { name: '從規則測試移除這一列' }).click();
  await expect(testBar(rsi)).toHaveCount(1);
  await expect(rsi.locator('.rules .tests')).toContainText('還沒有範例。');
  expect(errors).toEqual([]);
});

test('RBA3: rule tests go with the rules file, and with a base', async ({ page, context }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'variants.xlsx'); // header on row 3, alias column names
  await addFromPopover(rsi, '28.10404.0K1');
  await addFromPopover(rsi, '40.DIO00002.001');
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  const out = await exportRules(page, rsi);
  expect(out.extra.samples.map(x => [x.pn, x.key, x.file, x.want.type])).toEqual([['28.10404.0K1', 'Part_Number', 'variants.xlsx', 'Capacitor'], ['40.DIO00002.001', 'Part_Number', 'variants.xlsx', '']]);
  const file = { ...out.json, ...out.extra };

  const other = await context.newPage(); // someone else, nothing open
  const two = await openPage(other);
  await other.evaluate(() => localStorage.clear());
  await other.reload();
  await panel(other);
  await importFile(other, file);
  await expect(testBar(other)).toHaveText('規則測試：2 個範例都符合查看');
  await importFile(other, customRules()); // a file without tests keeps yours: they show what the new rules change
  // 40.DIO00002.001 has no Part_Type: its type was blank, and these rules fill in the rule's type
  await expect(testBar(other)).toHaveText('規則測試：1 個範例的結果變了查看');
  expect(await testList(other)).toEqual(['ok: 28.10404.0K1 | Capacitor · 0.1uF/X7R/0402/16V/GRM155R71C104KA88D', 'bad: 40.DIO00002.001 | Component_Type：— → Diode']);
  // a base brings its tests (those you do not have yet)
  await other.locator('.rules .tlist li[data-pn="40.DIO00002.001"]').getByRole('button', { name: '移除範例 40.DIO00002.001' }).click();
  await loadBase(other, file);
  await expect(other.locator('.toast')).toContainText('，加入 1 個規則範例。');
  // their own typeFallback stays under the base, so the base's 40 test shows the difference
  expect((await testList(other)).map(x => x.split(' | ')[0])).toEqual(['ok: 28.10404.0K1', 'bad: 40.DIO00002.001']);
  expect([...errors, ...two.errors]).toEqual([]);
});

// ── RBA4: the 轉換資訊 sheet ──
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(DIR, file))).digest('hex');
const masked = rows => Object.fromEntries(Object.entries(rows).map(([r, l]) => [r, l.map(v => v.replace(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/, '<time>'))]));

test('RBA4: the download adds 轉換資訊 after RSI_BOM: the source, the rules and the part numbers no rule matched', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xls');
  await rsi.getByLabel('Project Name').fill('Demo');
  const out = await download(page, rsi);
  await expect(rsi.locator('.toast')).toContainText('保留原本工作表並加上 RSI_BOM 與轉換資訊。');
  const info = infoSheet(out.buf);
  expect(info.sheets).toEqual(['Sheet1', 'RSI_BOM', '轉換資訊']);
  expect(masked(info.rows)).toEqual({
    1: ['RSI BOM Converter 轉換資訊'],
    3: ['來源檔案', 'basic.xls'],
    4: ['SHA-256', sha('basic.xls')], // of the file as opened (the .xls, not the converted workbook)
    5: ['工作表', 'Sheet1'],
    6: ['標題列', '6'],
    7: ['料號欄位', 'Part_Number'],
    8: ['轉換時間', '<time>'],
    9: ['專案名稱', 'Demo'],
    10: ['轉換列數', '16（有料號 14，沒有料號 2）'],
    11: ['規則', '未命名的規則'],
    12: ['基準規則', '（沒有）'],
    13: ['BOM 檢查', '單位寫法不一 1、缺少資料 4'], // RBB
    14: ['規則測試', '（沒有範例）'],
    16: ['未分類的料號：2 列（沒有符合的料號開頭，使用「Other」）'],
    17: ['part_number', 'Component_Type', 'Specifications', '# of parts', '來源列'],
    18: ['ab.lower.case', 'Other', '?', '1', '18'],
    19: ['99.MISC0001.000', 'Other', 'TH/Al 10x10', '1', '20'],
  });
  expect(info.merges).toEqual(['A1:E1', ...Array.from({ length: 12 }, (_, i) => `B${i + 3}:E${i + 3}`), 'A16:E16']);
  // the comparison with the original leaves this sheet out (RSI_BOM cell by cell: rsi-bom-page.spec.js)
  expect(workbook(out.buf).sheets).toEqual(readGolden('basic.xls').sheets);
  expect(errors).toEqual([]);
});

test('RBA4: with named rules, a base and rule tests; converting a download again replaces both sheets', async ({ page }) => {
  const { rsi, errors } = await openPage(page, { stored: myRules(), storage: { [INFO_KEY]: { meta: { name: 'My rules', version: '1.2', date: '2026-12-10', notes: 'line one\nline two' } } } });
  await panel(rsi);
  await loadBase(rsi, V1);
  await load(rsi, 'basic.xlsx');
  await addFromPopover(rsi, '28.10404.0K1');
  await rsi.locator('.rrow[data-prefix="28"] .typ').fill('MLCC'); // the test now differs, and so does the base
  await rsi.locator('.rrow[data-prefix="28"] .typ').fill('Capacitor X');
  const out = await download(page, rsi);
  const info = infoSheet(out.buf);
  expect(Object.fromEntries(Object.values(info.rows).filter(l => l.length === 2))).toMatchObject({
    來源檔案: 'basic.xlsx',
    'SHA-256': sha('basic.xlsx'),
    規則: `My rules v1.2（修改於 ${today()}）`,
    規則說明: 'line one\nline two',
    基準規則: 'Team v1（修改於 2026-11-01）；與基準不同 3 處', // 99 and 38 are theirs, 28 just changed
    規則測試: '1 個範例的結果變了：28.10404.0K1',
  });
  // the notes take two lines: the row is taller
  const notesRow = Object.entries(info.rows).find(([, l]) => l[0] === '規則說明')[0];
  expect(info.cells[`B${notesRow}`]).toBeTruthy();
  expect(Object.values(info.rows).find(l => l[0] === 'part_number')).toBeTruthy();

  // the downloaded file converts again: RSI_BOM and 轉換資訊 are replaced, not added twice
  await fileInput(rsi).setInputFiles({ name: 'basic_RSI.xlsx', mimeType: 'application/octet-stream', buffer: out.buf });
  await expect(rsi.locator('.fname')).toHaveText('basic_RSI.xlsx');
  const again = await download(page, rsi);
  expect(infoSheet(again.buf).sheets).toEqual(['Sheet1', 'RSI_BOM', '轉換資訊']);
  expect(infoSheet(again.buf).rows[3]).toEqual(['來源檔案', 'basic_RSI.xlsx']);
  expect(errors).toEqual([]);
});
