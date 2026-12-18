// TB13／TB14: Toolbox → TDDI 觸控設計評估 (tddi-touch). Ported from TDDI Touch Design Evaluator V1.2, updated to V1.4
// (RX mapping rules 1–4): PPI, source capacity, RX-mapping qualified or not, the recommended matrix and its alternatives
// match the original for every golden case (tests/legacy/fixtures/tddi-touch/golden.json, made by make.mjs from
// vendor/toolbox/tddi-touch-v1.4.html), including a chosen alternative and the error messages. Fixed: the touch capacity
// check is computed (was always "PASS"), errors no longer leave old results on screen, a reopened JSON keeps the chosen
// matrix, a reference matrix can be chosen when none qualifies; rule 3 / 4 limits are inputs. Real .xlsx; English.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine } from './helpers.js';

const golden = JSON.parse(fs.readFileSync(new URL('../fixtures/tddi-touch/golden.json', import.meta.url), 'utf8'));
const win = 'document.querySelector(\'#v2fToolboxScrim iframe[data-app="tddi-touch"]\').contentWindow';
const close = (a, b) => typeof b === 'number' ? Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)) : a === b;
const same = (a, b, msg) => { for (const [k, v] of Object.entries(b)) expect(close(a[k], v), `${msg} ${k}: ${a[k]} vs ${v}`).toBe(true); };

async function openApp(page) {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox').click();
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await dlg.getByRole('tab', { name: 'TDDI 觸控設計評估' }).click();
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('TDDI 觸控設計評估');
  const f = app.frameLocator('#v2fToolboxScrim iframe[data-app="tddi-touch"]');
  await expect(f.locator('#metrics .stat')).toHaveCount(4);
  return { app, errors, dlg, f };
}

test('TDDI touch evaluator: same results as the original V1.4 for every golden case', async ({ page }) => {
  const { errors } = await openApp(page);
  const got = await engine(page).evaluate(([w, cases]) => {
    const t = eval(w).afTddiTouch;
    return cases.map(c => {
      try {
        let r = t.evaluate(c.inputs, null);
        if (c.pick != null) { const o = r.options[c.pick]; r = t.evaluate(c.inputs, { x: o.x, y: o.y }); }
        return { ppi: r.ppi, diag: r.diag, displayCapacity: r.displayCapacity, displayOK: r.displayOK, touchCapacityPerIC: r.touchCap, touchOK: r.touchOK, rxMappingQualified: r.hasQualified, recommended: r.choice, alternatives: r.options };
      } catch (e) { return { error: e.message }; }
    });
  }, [win, golden]);
  golden.forEach((g, i) => {
    if (g.error) { expect(got[i].error, `case ${i}`).toBe(g.error); return; }
    expect(got[i].error, `case ${i}`).toBeUndefined();
    const { recommended, alternatives, ...rest } = g.results;
    same(got[i], rest, `case ${i}`);
    same(got[i].recommended, recommended, `case ${i} recommended`);
    expect(got[i].alternatives.length, `case ${i}`).toBe(alternatives.length);
    alternatives.forEach((z, j) => same(got[i].alternatives[j], z, `case ${i} alternative ${j}`));
    expect(Number(got[i].diag.toFixed(2)), `case ${i} diagonal`).toBe(Number(g.diagText.replace(' in', '')));
    expect(got[i].touchOK).toBe(true); // every matrix the search returns fits the IC
  });
  expect(errors).toEqual([]);
});

test('TDDI touch evaluator: matrix choice, capacity check, errors, JSON keeps the choice, .xlsx, English', async ({ page }) => {
  const { errors, dlg, f } = await openApp(page);
  // defaults (golden case 0): 17 in, 2 × 1440 nodes → 64 × 36, the best matrix passing RX mapping rules 1–4
  await expect(f.locator('#metrics .stat').first().locator('.val')).toHaveText('17in');
  await expect(f.locator('#touchMetrics .stat').first().locator('.val')).toHaveText('64 × 36');
  await expect(f.locator('#options tr')).toHaveCount(13);
  await expect(f.locator('#options tr.on td').nth(1)).toHaveText('64 × 36');
  await expect(f.locator('#rules li')).toHaveCount(4);
  await expect(f.locator('#rules .badge.bad')).toHaveCount(0);
  await expect(f.locator('#rxSub')).toContainText('RX MAPPING PASS');
  // the capacity check shows what it compares
  await expect(f.locator('#comparison tr').nth(7)).toContainText('PASS (1,152 ≤ 1,440)');
  // choosing an alternative keeps it; new inputs pick the best one again (the original's Calculate)
  const alt = await f.locator('#options tr').nth(3).getAttribute('data-x') + ' × ' + await f.locator('#options tr').nth(3).getAttribute('data-y');
  await f.locator('#options tr').nth(3).click();
  await expect(f.locator('#touchMetrics .stat').first().locator('.val')).toHaveText(alt);
  await expect(f.locator('#options tr.on td').nth(1)).toHaveText(alt);
  // JSON: the original's format; reopening keeps the chosen matrix
  const doc = await engine(page).evaluate(w => eval(w).afTddiTouch.json(), win);
  expect(doc.version).toBe('1.0');
  expect(`${doc.results.recommended.x} × ${doc.results.recommended.y}`).toBe(alt);
  expect(doc.results.rxMappingQualified).toBe(true);
  await f.getByRole('button', { name: '還原預設值' }).click();
  await expect(f.locator('#touchMetrics .stat').first().locator('.val')).toHaveText('64 × 36');
  await engine(page).evaluate(([w, d]) => eval(w).afTddiTouch.load(d), [win, doc]);
  await expect(f.locator('#touchMetrics .stat').first().locator('.val')).toHaveText(alt);
  // a V1.2 file has no rule limits: they take the defaults, not the values on screen
  await f.locator('#rxLimit').fill('400');
  const old = { ...doc, inputs: { ...doc.inputs } }; delete old.inputs.rxLimit; delete old.inputs.r3Max; delete old.inputs.pMin; delete old.inputs.pMax;
  await engine(page).evaluate(([w, d]) => eval(w).afTddiTouch.load(d), [win, old]);
  await expect(f.locator('#rxLimit')).toHaveValue('180');
  // no qualified matrix (golden case 19, limit 20): reference matrices only, and one of them can be chosen (TB14 fix)
  await f.locator('#rxLimit').fill('20');
  await expect(f.locator('#statusCard')).toHaveClass(/warn/);
  await expect(f.locator('#status')).toContainText('沒有符合 RX Mapping 的矩陣');
  await expect(f.locator('#optTitle')).toContainText('參考矩陣');
  await expect(f.locator('#touchMetrics .stat').first().locator('.val')).toHaveText('71 × 40');
  const ref = await f.locator('#options tr').nth(2).getAttribute('data-x') + ' × ' + await f.locator('#options tr').nth(2).getAttribute('data-y');
  await f.locator('#options tr').nth(2).click();
  await expect(f.locator('#touchMetrics .stat').first().locator('.val')).toHaveText(ref);
  // rule 4 range is an input: widening it lets more matrices qualify; a reversed range is an error
  await f.locator('#rxLimit').fill('180');
  await f.locator('#pMin').fill('7');
  await expect(f.locator('#metrics .stat.err')).toContainText('規則 4 的間距下限必須小於上限');
  await f.locator('#pMin').fill('5');
  await expect(f.locator('#touchMetrics .stat').first().locator('.val')).toHaveText('64 × 36');
  // a new input recommends again
  await f.getByRole('button', { name: '最多節點' }).click();
  await expect(f.locator('#touchMetrics .stat').first().locator('.val')).toHaveText('64 × 39');
  // source FAIL with MUX 1 (golden case 9)
  await f.locator('#smux').getByRole('button', { name: '1', exact: true }).click();
  await expect(f.locator('#display')).toContainText('FAIL');
  await expect(f.locator('#statusCard')).toHaveClass(/warn/);
  // an error clears the old results instead of leaving them under the message
  await f.locator('#touch').fill('0');
  await expect(f.locator('#metrics .stat.err')).toContainText('觸控通道必須是正數整數');
  await expect(f.locator('#touch')).toHaveAttribute('aria-invalid', 'true');
  await expect(f.locator('#touchCard')).toBeHidden();
  await f.locator('#touch').fill('1440');
  await expect(f.locator('#touchCard')).toBeVisible();
  // Excel: a real .xlsx
  const [dl] = await Promise.all([page.waitForEvent('download'), f.getByRole('button', { name: '匯出 Excel' }).click()]);
  expect(dl.suggestedFilename()).toBe('TDDI_Touch_Evaluation.xlsx');
  const bytes = fs.readFileSync(await dl.path());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  for (const n of ['明細', '其他矩陣', '簡化假設', 'Data']) expect(bytes.toString('utf8')).toContain(`name="${n}"`);
  // the toolbox's Apply reads the summary; tool search lists it
  expect(await engine(page).evaluate(() => window.afToolbox.readSummary())).toContain('觸控 64 × 39');
  expect(await engine(page).evaluate(() => window.afEditorTools.list())).toContain('tddi-touch');
  // English
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('TDDI touch evaluator');
  await expect(f.locator('#touchMetrics .stat').first().locator('.k')).toHaveText('Best sensor resolution');
  await expect(f.getByRole('button', { name: 'Most nodes' })).toHaveAttribute('aria-pressed', 'true');
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
  expect(errors).toEqual([]);
});
