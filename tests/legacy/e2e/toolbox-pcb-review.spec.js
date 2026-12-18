// TB15: Toolbox → PCB 線寬計算 → 多線審查 (pcb-trace-width, second tab). Ported from PCB Trace Width Review V5: every
// power rail (min width, design width with margin and step, ΔT, temperature, R, drop, loss, status) and every signal
// (differential impedance, ΔT, status) matches the original for every golden case (tests/legacy/fixtures/pcb-trace-review/
// golden.json, made by make.mjs from vendor/toolbox/pcb-trace-review-v5.html), and an error names the same field.
// Changed: a signal's spacing is checked against the default signal spacing (the original used the power spacing);
// an IPC-2152 column. Editable rows, the original's JSON opens, real .xlsx, Toolbox summary, English.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine } from './helpers.js';

const golden = JSON.parse(fs.readFileSync(new URL('../fixtures/pcb-trace-review/golden.json', import.meta.url), 'utf8'));
const win = 'document.querySelector(\'#v2fToolboxScrim iframe[data-app="pcb-trace"]\').contentWindow';
const close = (a, b) => typeof b === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)) : a === b;
const same = (a, b, keys, msg) => { for (const k of keys) expect(close(a[k], b[k]), `${msg} ${k}: ${a[k]} vs ${b[k]}`).toBe(true); };

async function openApp(page) {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox').click();
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('PCB 線寬計算');
  const f = app.frameLocator('#v2fToolboxScrim iframe[data-app="pcb-trace"]');
  await f.getByRole('tab', { name: '多線審查' }).click();
  await expect(f.locator('#rvStats .stat')).toHaveCount(3);
  return { app, errors, dlg, f };
}

test('PCB multi-trace review: same results as the original V5 for every golden case', async ({ page }) => {
  const { errors } = await openApp(page);
  const got = await engine(page).evaluate(([w, cases]) => {
    const rv = eval(w).afPcbReview;
    return cases.map(({ case: c }) => {
      const d = rv.defaults();
      for (const [k, v] of Object.entries(c.crit || {})) d.crit[k] = String(v);
      if (c.rails) d.rails = c.rails.map(([name, cur, unit, w2, s]) => ({ name, current: String(cur), unit, w: w2 == null ? null : String(w2), space: s == null ? null : String(s) }));
      if (c.signals) d.signals = c.signals.map(([name, type, w2, s, mA, z]) => ({ name, type, w: String(w2), space: String(s), mA: String(mA), target: String(z) }));
      try { return rv.review(d); } catch (e) { return { error: { crit: e.crit, rail: e.rail, signal: e.signal, key: e.key } }; }
    });
  }, [win, golden]);
  golden.forEach((g, i) => {
    if (g.error) {
      expect(got[i].error, `case ${i}: ${g.error}`).toBeTruthy();
      if (g.crit) expect(got[i].error.crit, `case ${i}`).toBe(g.crit);
      else if (g.rail != null) expect([got[i].error.rail, got[i].error.key], `case ${i}`).toEqual([g.rail, g.key]);
      else expect([got[i].error.signal, got[i].error.key], `case ${i}`).toEqual([g.signal, g.key]);
      return;
    }
    expect(got[i].error, `case ${i}`).toBeUndefined();
    same(got[i].inputs, g.inputs, Object.keys(g.inputs), `case ${i} inputs`);
    expect(got[i].power.length).toBe(g.power.length);
    g.power.forEach((p, j) => same(got[i].power[j], p, ['rail', 'unit', 'entered', 'current', 'minW', 'designW', 'space', 'dt', 'temp', 'Rmohm', 'vdrop', 'loss', 'status'], `case ${i} rail ${j}`));
    expect(got[i].signals.length).toBe(g.signals.length);
    g.signals.forEach((s, j) => {
      same(got[i].signals[j], s, ['signal', 'type', 'width', 'space', 'current', 'target', 'z', 'dt'], `case ${i} signal ${j}`);
      // the status matches unless the spacing check changed (signal default spacing instead of power default spacing)
      const p = g.inputs, changed = (s.space >= p.space) !== (s.space >= p.signalS - 1e-9);
      if (!changed) expect(got[i].signals[j].status, `case ${i} signal ${j} status`).toBe(s.status);
    });
  });
  // case 4: power spacing 0.2 > signal 0.15 — the original flags every TTL signal (REVIEW); here they pass
  expect(golden[4].signals.map(s => s.status)).toEqual(['FAIL', 'REVIEW', 'REVIEW', 'REVIEW', 'REVIEW']);
  expect(got[4].signals.map(s => s.status)).toEqual(['FAIL', 'PASS', 'PASS', 'PASS', 'PASS']);
  expect(errors).toEqual([]);
});

test('PCB multi-trace review: editing rows, errors, original JSON, .xlsx, summary, English', async ({ page }) => {
  const { errors, dlg, f } = await openApp(page);
  const rails = f.locator('#rvRails tbody tr'), sigs = f.locator('#rvSigs tbody tr');
  // defaults (golden case 0)
  await expect(rails).toHaveCount(7);
  await expect(sigs).toHaveCount(5);
  await expect(f.locator('#rvStats .val').first()).toHaveText('0.950mm');
  await expect(f.locator('#rvStats .val').nth(1)).toHaveText('110.75Ω');
  await expect(f.locator('#rvStats .val').nth(2)).toHaveText('REVIEW');
  await expect(rails.first().locator('[data-k="w"]')).toHaveAttribute('placeholder', '0.950');
  await expect(rails.first().locator('.c-ipc')).toHaveText('1.005');      // IPC-2152, 2 A, 1 oz, 10 °C (the single tab's check value)
  // a narrower design width than the minimum → REVIEW; clearing it goes back to the formula
  await rails.first().locator('[data-k="w"]').fill('0.5');
  await expect(rails.first().locator('.c-st')).toHaveText('REVIEW');
  await expect(rails.first().locator('[data-k="w"]')).toHaveClass(/ov/);
  await rails.first().locator('[data-k="w"]').fill('');
  await expect(rails.first().locator('.c-st')).toHaveText('PASS');
  // a signal matching its target passes; overall turns PASS*
  await sigs.first().locator('[data-k="target"]').fill('110');
  await expect(sigs.first().locator('.c-st')).toHaveText('PASS');
  await expect(f.locator('#rvStats .val').nth(2)).toHaveText('PASS*');
  // a TTL row has no differential target
  await expect(sigs.nth(1).locator('[data-k="target"]')).toBeDisabled();
  // the criteria: internal layer widens the rails (golden case 1)
  await f.locator('#rv-loc').selectOption('internal');
  await expect(f.locator('#rvStats .val').first()).toHaveText('2.500mm');
  await f.locator('#rv-loc').selectOption('external');
  // errors name their field and clear the numbers
  await f.locator('#rv-rise').fill('0');
  await expect(f.locator('#rvStats .stat.err')).toContainText('允許溫升請輸入 1 ~ 100');
  await expect(f.locator('#rv-rise')).toHaveAttribute('aria-invalid', 'true');
  await expect(rails.first().locator('.c-st')).toHaveText('—');
  await f.locator('#rv-rise').fill('10');
  await rails.nth(2).locator('[data-k="name"]').fill('');
  await expect(f.locator('#rvStats .stat.err')).toContainText('Rail 3：名稱需要 1–80 個字');
  await rails.nth(2).locator('[data-k="name"]').fill('VSP');
  // add and remove rows
  await f.getByRole('button', { name: '＋ 新增 Rail' }).click();
  await expect(rails).toHaveCount(8);
  await expect(rails.last().locator('[data-k="name"]')).toHaveValue('NEW_RAIL');
  await rails.last().getByRole('button', { name: '刪除' }).click();
  await expect(rails).toHaveCount(7);
  // our JSON round trip and the original's JSON (golden case 5: two typed widths, one typed spacing)
  await rails.nth(1).locator('[data-k="space"]').fill('0.3');
  const doc = await engine(page).evaluate(w => eval(w).afPcbReview.json(), win);
  expect(doc.app).toBe('pcb-trace-review');
  await f.getByRole('button', { name: '還原預設值' }).click();
  await expect(rails.nth(1).locator('[data-k="space"]')).toHaveValue('');
  await engine(page).evaluate(([w, d]) => eval(w).afPcbReview.load(d), [win, doc]);
  await expect(rails.nth(1).locator('[data-k="space"]')).toHaveValue('0.3');
  await expect(sigs.first().locator('[data-k="target"]')).toHaveValue('110');
  const v5 = { ...golden[5] }; delete v5.case;
  await engine(page).evaluate(([w, d]) => eval(w).afPcbReview.load(d), [win, v5]);
  await expect(rails).toHaveCount(4);
  await expect(rails.first().locator('[data-k="w"]')).toHaveValue('0.8');
  await expect(rails.nth(1).locator('[data-k="w"]')).toHaveValue('');
  await expect(rails.nth(1).locator('[data-k="space"]')).toHaveValue('0.1');
  await expect(rails.nth(2).locator('[data-k="w"]')).toHaveValue('');           // 0.05 typed = the formula value
  await expect(rails.nth(2).locator('[data-k="current"]')).toHaveValue('200');
  const r5 = await engine(page).evaluate(w => eval(w).afPcbReview.result(), win);
  r5.power.forEach((p, j) => expect(close(p.designW, golden[5].power[j].designW), `designW ${j}`).toBe(true));
  // Excel: a real .xlsx with four sheets
  const [dl] = await Promise.all([page.waitForEvent('download'), f.getByRole('button', { name: '匯出 Excel' }).click()]);
  expect(dl.suggestedFilename()).toBe('PCB_Trace_Review.xlsx');
  const bytes = fs.readFileSync(await dl.path());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  for (const n of ['電源 Rail', '訊號', '設計準則', '說明']) expect(bytes.toString('utf8')).toContain(`name="${n}"`);
  // the Toolbox reads the review summary on this tab, and the single trace again on the first tab
  expect(await engine(page).evaluate(() => window.afToolbox.readSummary())).toContain('PCB 多線審查：4 條電源');
  await f.getByRole('tab', { name: '單線計算' }).click();
  await expect(f.locator('#single')).toBeVisible();
  expect(await engine(page).evaluate(() => window.afToolbox.readSummary())).toContain('PCB 線寬 2.00mm');
  // English
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(dlg.getByRole('tab', { selected: true })).toHaveText('PCB trace width');
  await f.getByRole('tab', { name: 'Multi-trace review' }).click();
  await expect(f.locator('#rvStats .k').first()).toHaveText('Max design width');
  await expect(f.locator('#rvRails thead th').first()).toHaveText('Rail');
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
  expect(errors).toEqual([]);
});
