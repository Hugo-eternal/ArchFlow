// module: tools:bom — the rebuilt RSI BOM Converter page (legacy/tools/rsi-bom.html, v2-fix RB1–RB3), opened on its
// own, must show what the original shows for the same files: the golden files in tests/legacy/fixtures/rsi-bom/golden
// were captured from the original by rsi-bom.spec.js.
import { test, expect } from '@playwright/test';
import { screen, checkTab, workbook, readGolden, openPage, fileInput, load, download, badFiles, RULE_SCENARIOS, STORE_KEY, storedRules, exportRules } from './rsi-bom-shared.js';

const FILES = ['basic.xlsx', 'basic.xls', 'variants.xlsx', 'variants.xls', 'html-table.xls', 'xml2003.xls'];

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
  await load(rsi, 'basic.xlsx'); // RM3: opening the file again fills in the Functions kept for its part numbers
  await expect(rsi.getByLabel('Function 28.10404.0K1')).toHaveValue('Decoupling');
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
  let prev = '';
  for (const [name, buffer] of badFiles()) {
    await fileInput(rsi).setInputFiles({ name, mimeType: 'application/octet-stream', buffer });
    // the file is read after the input changes: wait for this file's message (each differs from the one before)
    await expect.poll(() => rsi.locator('.drop-err').textContent().catch(() => '')).not.toBe(prev);
    got[name] = prev = (await rsi.locator('.drop-err').textContent()).trim();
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

test('RV7: sheets with the same name in an Excel 2003 XML file are numbered from the name', async ({ page }) => {
  const { errors } = await openPage(page);
  const ws = '<Worksheet ss:Name="BOM"><Table><Row><Cell><Data ss:Type="String">Quantity</Data></Cell></Row></Table></Worksheet>';
  const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${ws}${ws}${ws}</Workbook>`;
  const names = await page.evaluate(async x => (await window.__rsi.readWorkbook(new TextEncoder().encode(x).buffer)).book.sheets.map(s => s.name), xml);
  expect(names).toEqual(['BOM', 'BOM_2', 'BOM_3']);
  expect(errors).toEqual([]);
});

test('DR3: the project name field is labelled in Chinese too; the Excel header stays Project Name', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  await expect(rsi.locator('label.grow > span')).toHaveText('專案名稱（Project Name）');
  await rsi.getByLabel('專案名稱（Project Name）').fill('Demo Board');
  const out = await download(page, rsi);
  const book = JSON.stringify(workbook(out.buf));
  expect(book).toContain('"Project Name:"');                 // the header written into the workbook is unchanged
  expect(book).toContain('Demo Board');
  expect(book).not.toContain('專案名稱');
  await page.goto(page.url().split('?')[0] + '?lang=en');
  await load(rsi, 'basic.xlsx');
  await expect(rsi.locator('label.grow > span')).toHaveText('Project Name');
  expect(errors).toEqual([]);
});

// RM1 (2026-12-17, the user's boss): a group rule (04 → ASIC) changed every part it covers, and editing the rule's prefix
// to one part number sent the group's other parts to Other. The type popover can now change one part only: a rule for its
// whole part number (longer prefixes win), so the rest of the group keeps its rule.
test('RM1: one part of a prefix group gets its own type; the rest of the group keeps the rule', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  const typeOf = pn => rsi.locator('.tbl tbody tr', { has: rsi.locator('td.mono', { hasText: pn }) }).locator('.type-btn');
  await expect(typeOf('28.10404.0K1')).toHaveText('Capacitor');
  await typeOf('28.10404.0K1').click();
  const pop = rsi.locator('.typepop');
  await expect(pop.locator('.tp-scope')).toContainText('只改這個料號 28.10404.0K1');
  await expect(pop.locator('input[value=group]')).toBeChecked();             // the group stays the default
  await pop.locator('input[value=one]').check();
  await pop.locator('input[list]').fill('MLCC');
  await pop.locator('.btn.primary').click();
  await expect(typeOf('28.10404.0K1')).toHaveText('MLCC');
  await expect(typeOf('28.22606.0M1')).toHaveText('Capacitor');
  await expect(rsi.locator('.toast')).toContainText('其他料號不變');
  // the new rule is the whole part number, marked as such; opening the popover again speaks of that one part
  await rsi.getByRole('button', { name: /轉換規則/ }).first().click();
  await expect(rsi.locator('.rrow[data-prefix="28.10404.0K1"] .dtag.part')).toHaveText('單一料號');
  await typeOf('28.10404.0K1').click();
  await expect(pop.locator('.tp-head')).toHaveText('只有料號 28.10404.0K1');
  await expect(pop.locator('.tp-scope')).toHaveCount(0);
  await page.keyboard.press('Escape');
  // and the download writes both types
  const book = JSON.stringify(workbook((await download(page, rsi)).buf).rsi);
  expect(book).toContain('"MLCC"');
  expect(book).toContain('"Capacitor"');
  expect(errors).toEqual([]);
});

// RM2 (2026-12-17): the prefix field took 12 characters (04.TCON0001.001 was cut), and editing a rule's prefix to one part
// number sent the rows the old prefix covered to Other without a word.
test('RM2: a whole part number fits the prefix; narrowing a rule warns and can add a rule instead', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  await rsi.getByRole('button', { name: /轉換規則/ }).first().click();
  const pfx = rsi.locator('.rrow[data-prefix="28"] input.pfx');
  await pfx.click();
  await pfx.fill('28.10404.0K1');
  await expect(rsi.locator('.rrow[data-prefix="28.10404.0K1"] input.pfx')).toHaveValue('28.10404.0K1');      // not cut at 12
  const warn = rsi.locator('.pfx-warn');
  await expect(warn).toContainText('原本符合「28」的 2 列會變成「Other」');   // 28.22606.0M1 and 28c0402.lower
  const typeOf = pn => rsi.locator('.tbl tbody tr', { has: rsi.locator('td.mono', { hasText: pn }) }).locator('.type-btn');
  await expect(typeOf('28.22606.0M1')).toHaveText('Other');
  await warn.getByRole('button', { name: '改成另外新增一條規則' }).click();
  await expect(warn).toHaveCount(0);
  await expect(typeOf('28.22606.0M1')).toHaveText('Capacitor');
  await expect(typeOf('28.10404.0K1')).toHaveText('Capacitor');
  await expect(rsi.locator('.rrow[data-prefix="28"]')).toHaveCount(1);
  await expect(rsi.locator('.rrow[data-prefix="28.10404.0K1"]')).toHaveCount(1);
  // a prefix that is long but still covers the same rows: no warning
  const p33 = rsi.locator('.rrow[data-prefix="33"] input.pfx');
  await p33.click(); await p33.fill('33.');
  await expect(rsi.locator('.pfx-warn')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// RM3 (2026-12-17): Function cells were typed again for every BOM. A Function typed for a part number is kept in this browser,
// filled in the next time a BOM has the part, and goes out and comes back with the rules file.
test('RM3: Functions are kept per part number, across files and through the rules file', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  await rsi.getByLabel('Function 28.10404.0K1').fill('Decoupling');
  await rsi.getByLabel('Function 02.ASIC0001.001').fill('TCON');
  await rsi.getByLabel('Function 02.ASIC0001.001').fill('');                // cleared: not kept
  await page.reload();
  await expect(page.locator('body')).toContainText('把 BOM 轉成 RSI 格式');
  await load(rsi, 'variants.xlsx');                                          // another BOM with the same part
  const cell = rsi.getByLabel('Function 28.10404.0K1');
  if (await cell.count()) await expect(cell.first()).toHaveValue('Decoupling');
  await load(rsi, 'basic.xlsx');
  await expect(rsi.getByLabel('Function 28.10404.0K1')).toHaveValue('Decoupling');
  await expect(rsi.getByLabel('Function 02.ASIC0001.001')).toHaveValue('');
  expect(JSON.stringify(workbook((await download(page, rsi)).buf).rsi)).toContain('"Decoupling"');
  // the rules file carries them; importing it into a fresh browser brings them back
  await rsi.getByRole('button', { name: /轉換規則/ }).first().click();
  const { json, extra } = await exportRules(page, rsi);
  expect(extra.functions).toEqual({ '28.10404.0K1': 'Decoupling' });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('body')).toContainText('把 BOM 轉成 RSI 格式');
  await load(rsi, 'basic.xlsx');
  await expect(rsi.getByLabel('Function 28.10404.0K1')).toHaveValue('');
  await rsi.getByRole('button', { name: /轉換規則/ }).first().click();
  await rsi.locator('.rules-foot input[type=file]').setInputFiles({ name: 'rules.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...json, ...extra })) });
  await expect(rsi.getByLabel('Function 28.10404.0K1')).toHaveValue('Decoupling');
  expect(errors).toEqual([]);
});

// RM4 (2026-12-17): the RSI sheet kept the template's column widths and sized rows by Specifications only, so a long vendor
// name wrapped to three lines in a one-line row and the text overlapped. Columns now widen to their text (the template's
// width is the least, with a cap) and each row is as tall as its most wrapped cell.
test('RM4: the RSI sheet widens columns to their text and sizes rows by every column', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  const H = ['ItemNumber', 'Quantity', 'Part_Number', 'Part Reference', 'Part_Type', 'Value', 'Maker', 'Maker_Part_Number', 'Temperature_Characteristics', 'Package', 'Rate_Voltage', 'Inductor_Value_Unit_Uh', 'Tolerance', 'Power_Raing_Unit_W', 'Maximum_Rate_Current'];
  const row = o => H.map(k => o[k] ?? '');
  const rows = [[], [], [], [], [], H,
    row({ ItemNumber: 1, Quantity: 1, Part_Number: '33.10002.0F1', Value: '10K', Maker: 'Yageo', Maker_Part_Number: 'RC0402FR-0710KL', Package: '0402', Tolerance: '1%', Power_Raing_Unit_W: '1/16' }),
    row({ ItemNumber: 2, Quantity: 12, Part_Number: '28.10404.0K1', Value: '0.1uF', Maker: 'Murata Manufacturing Co., Ltd.', Maker_Part_Number: 'GRM155R71C104KA88D', Temperature_Characteristics: 'X7R', Package: '0402', Rate_Voltage: '16V' }),
    row({ ItemNumber: 3, Quantity: 1, Part_Number: '99.MISC0001.000', Value: 'Very long specification text '.repeat(6).trim(), Maker: '台灣某某電子股份有限公司', Package: 'TH' })];
  const html = '<html><head><meta charset="utf-8"></head><body><table>' + rows.map(r => '<tr>' + r.map(v => `<td>${v}</td>`).join('') + '</tr>').join('') + '</table></body></html>';
  await fileInput(rsi).setInputFiles({ name: 'long.xls', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from(html) });
  await expect(rsi.locator('.tbl tbody tr').first()).toBeVisible();
  const { rsi: sheet } = workbook((await download(page, rsi)).buf);
  const width = col => sheet.cols.find(c => c.min === col).width;
  // C Function, D Component_Type, E Specifications, F vendor, G part_number, H # of parts
  expect(width(3)).toBe(15.7);                       // short text: the template's width
  expect(width(6)).toBeGreaterThanOrEqual(30);       // vendor: Murata Manufacturing Co., Ltd. on one line
  expect(width(6)).toBeLessThanOrEqual(45);
  expect(width(5)).toBe(80);                         // Specifications: capped, the rest wraps
  const ht = r => sheet.rows[String(r)];
  expect(ht(10)).toBeLessThan(34);                   // Murata on one line now: no three-line row needed
  expect(ht(11)).toBeGreaterThan(ht(9));              // the long specification wraps: a taller row
  expect(errors).toEqual([]);
});
