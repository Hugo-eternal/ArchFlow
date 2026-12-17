// TB12: Toolbox → LCD 介面頻寬計算 (lcd-bandwidth). Ported from LCD Interface Bandwidth Calculator V1.2: the results match
// the original for every golden case (tests/legacy/fixtures/lcd-bandwidth/golden.json, made by make.mjs from
// vendor/toolbox/lcd-bandwidth-v1.2.html); errors are the same; the JSON file round-trips; the Excel file is a real .xlsx;
// assumptions are listed; English follows the UI; listed in the editor's tool search.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine } from './helpers.js';

const golden = JSON.parse(fs.readFileSync(new URL('../fixtures/lcd-bandwidth/golden.json', import.meta.url), 'utf8'));
const win = 'document.querySelector(\'#v2fToolboxScrim iframe[data-app="lcd-bandwidth"]\').contentWindow';
const close = (a, b) => typeof a === 'number' ? Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)) : a === b;

async function openApp(page) {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox').click();
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await dlg.getByRole('tab', { name: 'LCD 介面頻寬計算' }).click();
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('LCD 介面頻寬計算');
  const f = app.frameLocator('#v2fToolboxScrim iframe[data-app="lcd-bandwidth"]');
  await expect(f.locator('#metrics .stat')).toHaveCount(6);
  return { app, errors, dlg, f };
}

test('LCD interface bandwidth: same results as the original V1.2 for every golden case', async ({ page }) => {
  const { errors } = await openApp(page);
  const got = await engine(page).evaluate(([w, cases]) => {
    const a = eval(w).afLcdBandwidth;
    return cases.map(c => { try { const r = a.compute(c.inputs); return { results: Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'a')), inputs: r.a, icComparison: a.comparisonRows(r) }; } catch (e) { return { error: e.message }; } });
  }, [win, golden]);
  golden.forEach((g, i) => {
    if (g.error) { expect(got[i].error, `case ${i}`).toBe(g.error); return; }
    expect(got[i].error, `case ${i}`).toBeUndefined();
    for (const [k, v] of Object.entries(g.results)) expect(close(got[i].results[k], v), `case ${i} ${k}: ${got[i].results[k]} vs ${v}`).toBe(true);
    g.icComparison.forEach((z, j) => { for (const [k, v] of Object.entries(z)) expect(v === null ? got[i].icComparison[j][k] === null : close(got[i].icComparison[j][k], v), `case ${i} IC ${j + 1} ${k}`).toBe(true); });
  });
  expect(errors).toEqual([]);
});

test('LCD interface bandwidth: form, detail table, errors, JSON round trip, .xlsx, English', async ({ page }) => {
  const { app, errors, dlg, f } = await openApp(page);
  const stat = i => f.locator('#metrics .stat').nth(i);
  // defaults (golden case 0): 2560 × 1440 @ 60 Hz, 10 % blanking, LVDS P2P, 2 ICs × 2 ports, 4 pairs
  await expect(stat(0).locator('.val')).toHaveText('243.3024MHz');
  await expect(stat(4).locator('.val')).toHaveText('425.7792Mbps');
  await expect(stat(5)).toContainText('常見映射');
  await expect(f.locator('#detail tr')).toHaveCount(golden[0].detail.length);
  expect(await f.locator('#detail tr td:nth-child(2)').allTextContents()).toEqual(golden[0].detail.map(v => v.replace('p2p', '點對點')));
  await expect(f.locator('#portTable tr')).toHaveCount(4);
  await expect(f.locator('#icCompare tr.on td').first()).toHaveText('2（目前）');
  await expect(f.locator('#asm li')).toHaveCount(4);
  // 10 bpc on 4 pairs: mapping must be confirmed
  await f.getByRole('button', { name: '10 bpc' }).click();
  await expect(stat(5)).toContainText('確認映射');
  await expect(f.locator('#statusCard')).toHaveClass(/warn/);
  // eDP 3 lanes is refused like the original; 4 lanes HBR2 passes
  await f.getByRole('button', { name: 'eDP' }).click();
  await f.locator('#lanes').getByRole('button', { name: '3' }).click();
  await expect(f.locator('#metrics .stat.err')).toContainText('eDP 只支援 1、2 或 4 lane');
  await f.locator('#lanes').getByRole('button', { name: '4' }).click();
  await f.getByRole('button', { name: '8 bpc' }).click();
  await expect(stat(5)).toContainText('PASS');
  // the coding picks a matching rate; a wrong pair is refused
  await f.getByRole('button', { name: '128b/132b' }).click();
  await expect(f.locator('#link')).toHaveValue('10');
  await f.locator('#link').selectOption('5.4');
  await expect(f.locator('#metrics .stat.err')).toContainText('UHBR');
  await f.getByRole('button', { name: '8b/10b' }).click();
  // a bad resolution marks the field
  await f.locator('#x').fill('0');
  await expect(f.locator('#x')).toHaveAttribute('aria-invalid', 'true');
  await f.locator('#x').fill('3840');
  await expect(f.locator('#x')).not.toHaveAttribute('aria-invalid', 'true');
  // JSON: the original's format; loading it restores the inputs
  const doc = await engine(page).evaluate(w => eval(w).afLcdBandwidth.json(), win);
  expect(doc.version).toBe('1.0');
  expect(doc.inputs).toMatchObject({ x: 3840, interface: 'eDP', lanes: 4 });
  await f.getByRole('button', { name: '還原預設值' }).click();
  await expect(f.locator('#x')).toHaveValue('2560');
  await engine(page).evaluate(([w, d]) => eval(w).afLcdBandwidth.load(d), [win, doc]);
  await expect(f.locator('#x')).toHaveValue('3840');
  await expect(f.getByRole('button', { name: 'eDP' })).toHaveAttribute('aria-pressed', 'true');
  // the original's own JSON export opens too
  await engine(page).evaluate(([w, d]) => eval(w).afLcdBandwidth.load({ inputs: d }), [win, golden[1].inputs]);
  await expect(f.getByRole('button', { name: '多點共用' })).toHaveAttribute('aria-pressed', 'true');
  // Excel: a real .xlsx (zip) with five sheets
  const [dl] = await Promise.all([page.waitForEvent('download'), f.getByRole('button', { name: '匯出 Excel' }).click()]);
  expect(dl.suggestedFilename()).toBe('LCD_Interface_Bandwidth.xlsx');
  const bytes = fs.readFileSync(await dl.path());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  const text = bytes.toString('utf8');
  for (const n of ['明細', '各連結', 'IC 數量比較', '簡化假設', 'Data']) expect(text).toContain(`name="${n}"`);
  // the toolbox's Apply reads the summary
  expect(await engine(page).evaluate(() => window.afToolbox.readSummary())).toContain('PCLK 243.302 MHz');
  // listed in the editor's tool search data
  expect(await engine(page).evaluate(() => window.afEditorTools.list())).toContain('lcd-bandwidth');
  // English
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('LCD interface bandwidth');
  await expect(stat(0).locator('.k')).toHaveText('Total pixel clock');
  await expect(f.getByRole('button', { name: 'Multi-drop', exact: true })).toBeVisible();
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
  void app;
  expect(errors).toEqual([]);
});
