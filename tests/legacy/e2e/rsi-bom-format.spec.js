// module: tools:bom — the RSI BOM Converter's output formats (v2-fix RBD). The RSI layout is the built-in format and
// cannot be changed; a format of one's own is made by copying one or importing a format file, kept in the browser
// (archflow-rsi-formats-v1), and the download, Copy table and the conversion info follow the chosen one.
import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { openPage, load, download, infoSheet, readGolden, exportRules, workbook, stringify } from './rsi-bom-shared.js';
import { readXlsx, cellText } from './xlsx-read.js';

const dialog = rsi => rsi.locator('dialog.fmtdlg');
const RSI_FORMAT = {
  name: 'RSI', sheet: 'RSI_BOM', startCol: 3, infoRow: 5, headerRow: 8, numericQty: true, noPnSection: true, totalRow: true,
  cols: [
    { key: 'fn', header: 'Function', width: 15.7 }, { key: 'type', header: 'Component_Type', width: 21.9, bold: true },
    { key: 'spec', header: 'Specifications', width: 53.6 }, { key: 'vendor', header: 'vendor', width: 14.9 },
    { key: 'pn', header: 'part_number', width: 23.6 }, { key: 'qty', header: '# of parts', width: 17.9 },
  ],
};
async function exportFormat(page, rsi) {
  const [dl] = await Promise.all([page.waitForEvent('download'), dialog(rsi).getByRole('button', { name: '匯出格式檔' }).click()]);
  return { name: dl.suggestedFilename(), json: JSON.parse(fs.readFileSync(await dl.path(), 'utf8')), path: await dl.path() };
}
const jsonFile = (name, data) => ({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
const formatInput = rsi => dialog(rsi).locator('input[type=file]');
/** A short list: part number, quantity, Specifications and the BOM's own Part Reference, from A1, no info rows. */
async function makeShortList(rsi) {
  await rsi.getByRole('button', { name: '管理格式' }).click();
  await dialog(rsi).getByRole('button', { name: '複製成新格式' }).click();
  const d = dialog(rsi);
  await expect(d.getByLabel('格式名稱')).toHaveValue('RSI 副本');
  await d.getByLabel('格式名稱').fill('Short list');
  await d.getByLabel('工作表名稱').fill('Parts');
  await d.getByRole('checkbox', { name: /在標題列上方寫入轉換資訊/ }).uncheck();
  await d.getByLabel('起始欄').fill('a'); await d.getByLabel('起始欄').press('Enter');
  await d.getByLabel('標題列', { exact: true }).fill('1'); await d.getByLabel('標題列', { exact: true }).press('Enter');
  await d.getByRole('checkbox', { name: /沒有料號的列另成一段/ }).uncheck();
  await d.getByRole('button', { name: '移除第 1 欄' }).click(); // Function
  await d.getByRole('button', { name: '移除第 3 欄' }).click(); // vendor
  await d.getByLabel('第 1 欄的內容').selectOption('bom:Part Reference'); // was Component_Type: the header follows
  await d.getByRole('button', { name: '第 1 欄往後' }).click();
  await d.getByLabel('第 1 欄標題').fill('Spec');
  await d.getByLabel('第 2 欄寬度').fill('30'); await d.getByLabel('第 2 欄寬度').press('Enter');
  await expect(d.locator('.fmt-prev')).toHaveText('寫到工作表「Parts」：標題在第 1 列，A 到 D 欄。');
}

test('RBD: the built-in RSI format cannot be changed and can be exported as a format file', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  await expect(rsi.locator('.fmt-select')).toHaveValue('rsi');
  await rsi.getByRole('button', { name: '管理格式' }).click();
  const d = dialog(rsi);
  await expect(d.getByRole('radio', { name: /RSI/ })).toHaveAttribute('aria-checked', 'true');
  await expect(d.getByRole('radio', { name: /RSI/ })).toBeFocused();
  await expect(d.getByText('內建的 RSI 格式不能修改')).toBeVisible();
  await expect(d.getByLabel('格式名稱')).toBeDisabled();
  await expect(d.locator('.fmt-cols tbody tr')).toHaveCount(6);
  await expect(d.getByRole('button', { name: '刪除這個格式' })).toHaveCount(0);
  const file = await exportFormat(page, rsi);
  expect(file.name).toBe('RSI_format.json');
  expect(file.json).toEqual({ app: 'ArchFlow RSI BOM Converter', kind: 'output-format', version: 1, format: RSI_FORMAT });
  const { name, noPnSection, totalRow, ...layout } = RSI_FORMAT;
  expect(await page.evaluate(() => window.__rsi.LAYOUT)).toEqual({ ...layout }); // the same layout as before formats
  await page.keyboard.press('Escape');
  await expect(d).toHaveCount(0);
  await expect(rsi.getByRole('button', { name: '管理格式' })).toBeFocused();
  // the download is the RSI one, the same as the original's, and the conversion info has no format row
  const out = await download(page, rsi), want = readGolden('basic.xlsx');
  expect(out.name).toBe('basic_RSI.xlsx');
  const got = workbook(out.buf);
  expect(got.sheets).toEqual(want.sheets);
  expect(stringify(got.rsi)).toBe(stringify(want.rsi));
  expect(Object.values(infoSheet(out.buf).rows).map(l => l[0])).not.toContain('輸出格式');
  expect(errors).toEqual([]);
});

test('RBD: a format of one\'s own writes its columns, positions and options', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await rsi.locator('.src .project').fill('P-1');
  await makeShortList(rsi);
  await dialog(rsi).getByRole('button', { name: '完成' }).click();
  await expect(rsi.locator('.fmt-select option:checked')).toHaveText('Short list');
  await expect(rsi.locator('.bar [data-act=download]')).toHaveText('下載 Excel（Short list）');
  await expect(rsi.locator('.src .project')).toHaveAttribute('placeholder', '這個格式不寫轉換資訊，只記在轉換資訊工作表');
  const { name, buf } = await download(page, rsi);
  expect(name).toBe('checks_Short list.xlsx');
  await expect(rsi.locator('.toast')).toContainText('保留原本工作表並加上 Parts 與轉換資訊。');
  const wb = readXlsx(buf), sh = wb.sheet('Parts');
  expect(wb.sheets).toEqual(['Sheet1', 'Parts', '轉換資訊']);
  const grid = Object.fromEntries(Object.entries(sh.cells).map(([a, c]) => [a, c.f ? `=${c.f}` : cellText(c)]));
  expect(grid).toEqual({
    A1: 'Spec', B1: 'Part Reference', C1: 'part_number', D1: '# of parts',
    A2: '0.1uF/X7R/0402/16V/GRM155R71C104KA88D', B2: 'C1-C4', C2: '28.10404.0K1', D2: '4',
    A3: '0.1UF/X7R/0402/16 V/GRM155R71C104KA88D', B3: 'C5-C8', C3: '28.10404.0K1', D3: '3',
    A4: '22µF/X5R/0805/25/CL21A226MAQNNNE', B4: 'C20, C21', C4: '28.22606.0M1', D4: '2',
    A5: '10K/0402/1/16W/RC0402FR-0710KL', B5: 'R1 R2', C5: '33.10002.0F1', D5: '2',
    A6: '10K/0402/1/16W/RC0402FR-0710KL', B6: 'R3', C6: '33.10002.0F1', D6: '1',
    A7: 'BAT54/SOT-23/30V', B7: 'D1', C7: '40.DIO00001.001', D7: '1',
    A8: grid.A8, B8: grid.B8, C8: grid.C8, D8: grid.D8, A9: grid.A9, B9: grid.B9, C9: grid.C9, D9: grid.D9,
    C11: 'Total # of parts', D11: '=SUM(D2:D9)',
  });
  expect(typeof sh.cells.D2.v).toBe('number');
  expect(sh.cols).toEqual([{ min: 1, max: 1, width: 53.6 }, { min: 2, max: 2, width: 30 }, { min: 3, max: 3, width: 23.6 }, { min: 4, max: 4, width: 17.9 }]);
  expect(sh.merges).toEqual([]);
  // the conversion info names the format, and keeps the project name this format does not write
  const info = infoSheet(buf);
  expect(Object.values(info.rows).find(l => l[0] === '輸出格式')).toEqual(['輸出格式', 'Short list（工作表 Parts）']);
  expect(Object.values(info.rows).find(l => l[0] === '專案名稱')).toEqual(['專案名稱', 'P-1']);
  expect(errors).toEqual([]);
});

test('RBD: Copy table follows the format', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await makeShortList(rsi);
  await page.keyboard.press('Escape');
  await rsi.getByRole('button', { name: '複製表格' }).click();
  await expect(rsi.locator('.toast')).toContainText('已複製 8 列');
  const clip = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    return { text: await (await item.getType('text/plain')).text(), html: await (await item.getType('text/html')).text() };
  });
  const lines = clip.text.split('\n');
  expect(clip.html).toContain('font-weight:bold">C1-C4</td>'); // Part Reference took over Component_Type's bold
  expect(lines.slice(0, 3)).toEqual(['Spec\tPart Reference\tpart_number\t# of parts', '0.1uF/X7R/0402/16V/GRM155R71C104KA88D\tC1-C4\t28.10404.0K1\t4', '0.1UF/X7R/0402/16 V/GRM155R71C104KA88D\tC5-C8\t28.10404.0K1\t3']);
  expect(lines).toHaveLength(9);
  expect(errors).toEqual([]);
});

test('RBD: what keeps a format from being written is shown, and the download waits for it', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await rsi.getByRole('button', { name: '管理格式' }).click();
  const d = dialog(rsi), err = d.locator('.fmt-err li');
  await d.getByRole('button', { name: '複製成新格式' }).click();
  await d.getByLabel('工作表名稱').fill('sheet1');
  await expect(err).toHaveText(['和來源工作表「Sheet1」同名，下載時會取代 BOM，請換一個名稱。']);
  await d.getByLabel('工作表名稱').fill('A/B');
  await expect(err).toHaveText(['工作表名稱不能有 [ ] : * ? / \\，也不能以 \' 開頭或結尾。']);
  await d.getByLabel('工作表名稱').fill('轉換資訊');
  await expect(err).toHaveText(['「轉換資訊」是轉換資訊工作表的名稱，請換一個。']);
  await d.getByLabel('工作表名稱').fill('');
  await d.getByLabel('標題列', { exact: true }).fill('6'); await d.getByLabel('標題列', { exact: true }).press('Enter');
  await expect(err).toHaveText(['請填寫工作表名稱。', '轉換資訊占第 5–7 列，標題列要在第 8 列以後。']);
  await expect(d.getByLabel('標題列', { exact: true })).toBeFocused(); // redrawn in place
  await page.keyboard.press('Escape');
  await rsi.locator('.bar [data-act=download]').click();
  await expect(rsi.locator('.toast')).toHaveText(/輸出格式「RSI 副本」要先修正：請填寫工作表名稱。/);
  expect(errors).toEqual([]);
});

test('RBD: formats are kept, shared as files and deleted', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await makeShortList(rsi);
  const file = await exportFormat(page, rsi);
  expect(file.name).toBe('Short list_format.json');
  expect(file.json.format).toEqual({
    name: 'Short list', sheet: 'Parts', startCol: 1, infoRow: 0, headerRow: 1, numericQty: true, noPnSection: false, totalRow: true,
    cols: [{ key: 'spec', header: 'Spec', width: 53.6 }, { key: 'bom:Part Reference', header: 'Part Reference', width: 30, bold: true }, { key: 'pn', header: 'part_number', width: 23.6 }, { key: 'qty', header: '# of parts', width: 17.9 }],
  });
  // kept in this browser
  await page.reload();
  await load(rsi, 'checks.xlsx');
  await expect(rsi.locator('.fmt-select option:checked')).toHaveText('Short list');
  // another person imports the file; importing a newer copy replaces it
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await load(rsi, 'checks.xlsx');
  await rsi.getByRole('button', { name: '管理格式' }).click();
  await formatInput(rsi).setInputFiles(file.path);
  await expect(rsi.locator('.toast')).toHaveText(/已加入格式「Short list」並改用它。/);
  await expect(dialog(rsi).getByRole('radio', { name: /Short list/ })).toHaveAttribute('aria-checked', 'true');
  await formatInput(rsi).setInputFiles(jsonFile('short.json', { ...file.json, format: { ...file.json.format, sheet: 'Parts v2' } }));
  await expect(rsi.locator('.toast')).toHaveText(/已更新格式「Short list」。/);
  await expect(dialog(rsi).locator('.fmt-item')).toHaveCount(2);
  await expect(dialog(rsi).getByLabel('工作表名稱')).toHaveValue('Parts v2');
  // the wrong kind of file in either place
  await formatInput(rsi).setInputFiles(jsonFile('rules.json', { app: 'ArchFlow RSI BOM Converter', version: 1, config: readGolden('rules-default').config }));
  await expect(rsi.locator('.toast')).toHaveText(/這是規則檔，請在「轉換規則」面板匯入。/);
  await formatInput(rsi).setInputFiles(jsonFile('bad.json', { app: 'ArchFlow RSI BOM Converter', kind: 'output-format', version: 1, format: { name: 'X', sheet: 'a:b', cols: [{ key: 'pn' }] } }));
  await expect(rsi.locator('.toast')).toHaveText(/無法使用這個格式檔：工作表名稱不能有/);
  await page.keyboard.press('Escape');
  await rsi.getByRole('button', { name: '轉換規則' }).click();
  await rsi.locator('.rules-foot input[type=file]').setInputFiles(file.path);
  await expect(rsi.locator('.toast')).toHaveText(/這是輸出格式檔，請在「管理格式」匯入。/);
  expect((await exportRules(page, rsi)).json.config).toEqual(readGolden('rules-default').config); // the rules did not change
  // deleting goes back to RSI
  await rsi.getByRole('button', { name: '管理格式' }).click();
  await dialog(rsi).getByRole('button', { name: '刪除這個格式' }).click();
  await expect(rsi.locator('.toast')).toHaveText(/已刪除格式「Short list」，改用 RSI。/);
  await expect(dialog(rsi).locator('.fmt-item')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(rsi.locator('.bar [data-act=download]')).toHaveText('下載 RSI Excel');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('archflow-rsi-formats-v1')))).toEqual({ active: 'rsi', list: [] });
  expect(errors).toEqual([]);
});

test('RV2: an earlier output sheet is replaced whatever the case of its name (Excel ignores it)', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  const first = await download(page, rsi);
  // the same workbook with the output sheet renamed in another case, opened again
  await page.evaluate(async b64 => {
    const R = window.__rsi, bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), files = await R.unzip(bytes.buffer);
    const wb = new TextDecoder().decode(files.get('xl/workbook.xml'));
    files.set('xl/workbook.xml', new TextEncoder().encode(wb.replace('name="RSI_BOM"', 'name="Rsi_Bom"')));
    await R.openBuffer(await (await R.zip(files)).arrayBuffer(), 'again.xlsx');
  }, first.buf.toString('base64'));
  await expect(rsi.locator('.bar [data-act=download]')).toBeEnabled();
  expect(await page.evaluate(() => window.__rsi.state.sheet)).toBe('Sheet1');
  const again = await download(page, rsi);
  const names = readXlsx(again.buf).sheets;
  expect(names.filter(n => n.toLowerCase() === 'rsi_bom')).toEqual(['RSI_BOM']);
  expect(names).toEqual(readXlsx(first.buf).sheets);
  expect(errors).toEqual([]);
});

test('RV4: a sheet of one\'s own named Info is kept; an Info sheet an earlier conversion wrote is replaced', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  const first = await download(page, rsi);
  // reopen a copy with one sheet renamed to Info, and download again
  const reopen = (from, name) => page.evaluate(async ([b64, from, name]) => {
    const R = window.__rsi, bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), files = await R.unzip(bytes.buffer);
    const wb = new TextDecoder().decode(files.get('xl/workbook.xml'));
    files.set('xl/workbook.xml', new TextEncoder().encode(wb.replace(`name="${from}"`, 'name="Info"')));
    await R.openBuffer(await (await R.zip(files)).arrayBuffer(), name);
  }, [first.buf.toString('base64'), from, name]);
  // the BOM itself on a sheet called Info: it stays in the download
  await reopen('Sheet1', 'own.xlsx');
  await expect(rsi.locator('.bar [data-act=download]')).toBeEnabled();
  expect(await page.evaluate(() => window.__rsi.state.sheet)).toBe('Info');
  expect(readXlsx((await download(page, rsi)).buf).sheets).toEqual(['Info', 'RSI_BOM', '轉換資訊']);
  // the RSI_BOM an earlier conversion wrote, renamed Info: it is replaced, as before
  await reopen('RSI_BOM', 'old.xlsx');
  await expect(rsi.locator('.bar [data-act=download]')).toBeEnabled();
  expect(readXlsx((await download(page, rsi)).buf).sheets).toEqual(['Sheet1', 'RSI_BOM', '轉換資訊']);
  expect(errors).toEqual([]);
});

test('RV8: the type popover only creates a rule whose prefix starts the part number, and names the prefix it used', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'basic.xlsx');
  const row = rsi.locator('.tbl tbody tr').filter({ has: rsi.locator('td.c-src', { hasText: /^20$/ }) });
  const pn = (await row.locator('td').nth(5).textContent()).trim(), rules = () => page.evaluate(() => window.__rsi.state.cfg.rules.length);
  const before = await rules();
  await row.locator('.type-btn').click();
  const pop = rsi.locator('.typepop'), prefix = pop.locator('.tp-row', { hasText: '料號開頭' }).locator('input');
  await prefix.fill('ZZ');
  await pop.getByLabel('Component_Type').fill('Heatsink');
  await pop.locator('.tp-acts .btn.primary').click();
  await expect(pop.locator('.tp-err')).toHaveText(`料號 ${pn} 不是以「ZZ」開頭，這條規則不會用在這一列。`);
  await expect(prefix).toBeFocused();
  await expect(prefix).toHaveAttribute('aria-invalid', 'true');
  expect(await rules()).toBe(before);
  // empty: the first two characters, named in the message
  await prefix.fill('');
  await expect(pop.locator('.tp-err')).toBeHidden();
  await pop.locator('.tp-acts .btn.primary').click();
  await expect(pop).toHaveCount(0);
  await expect(rsi.locator('.toast')).toContainText(`已為 ${pn.slice(0, 2)} 開頭建立「Heatsink」規則。`);
  expect(await rules()).toBe(before + 1);
  expect(errors).toEqual([]);
});

test('RV9: Copy table\'s plain text keeps one line per row when a cell holds a tab or line break', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  await page.evaluate(() => { window.__rsi.state.fns[2] = 'Bulk\tcap\non 5V'; });
  await rsi.getByRole('button', { name: '複製表格' }).click();
  await expect(rsi.locator('.toast')).toContainText('已複製 8 列');
  const text = await page.evaluate(async () => { const [item] = await navigator.clipboard.read(); return (await item.getType('text/plain')).text(); });
  const lines = text.split('\n');
  expect(lines).toHaveLength(9);
  expect(lines[1].split('\t')[0]).toBe('Bulk cap on 5V');
  expect(lines.every(l => l.split('\t').length === lines[0].split('\t').length)).toBe(true);
  expect(errors).toEqual([]);
});

test('CT2: row numbers, the check count and the separator row reach 4.5:1', async ({ page }) => {
  const { rsi, errors } = await openPage(page);
  await load(rsi, 'checks.xlsx');
  const r = await page.evaluate(() => {
    const lum = c => { const [R, G, B] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * R + 0.7152 * G + 0.0722 * B; };
    const bg = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
    const ratio = el => { const a = lum(getComputedStyle(el).color), b = lum(bg(el)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    const q = s => document.querySelector(s);
    return { head: ratio(q('.tbl thead th.c-src')), rows: Math.min(...[...document.querySelectorAll('.tbl tbody td.c-src')].map(ratio)), badge: ratio(q('.badge.warn')), sep: ratio(q('.tbl tr.sep td')) };
  });
  for (const [k, v] of Object.entries(r)) expect(v, k).toBeGreaterThanOrEqual(4.5);
  expect(errors).toEqual([]);
});
