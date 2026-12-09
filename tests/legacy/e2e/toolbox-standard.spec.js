// TB4: Toolbox → 電阻分壓／回授計算 → 標準值. The closest E-series value, or two parts in series / parallel
// (resistors add in series, capacitors in parallel); engineering input (7.15k, 4k7, 100n); English follows the UI.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

const frame = 'document.querySelector(\'#v2fToolboxScrim iframe[data-app="divider"]\').contentWindow';

test('standard values: closest single, series and parallel pairs, capacitors, English', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.locator('.af2-tools-home.is-board .af2-tool-tile.is-toolbox').click();
  const dlg = app.getByRole('dialog', { name: 'Tool Box' });
  await dlg.getByRole('tab', { name: '電阻分壓／回授計算' }).click();
  const rd = app.frameLocator('#v2fToolboxScrim iframe[data-app="divider"]');
  await rd.getByRole('button', { name: '標準值' }).click();
  await expect(rd.locator('#stdView')).toBeVisible();
  await expect(rd.locator('#pairCand')).toBeHidden();
  // 7.15 kΩ in E24: 6.8k / 7.5k single, 6.8k + 360 in series, 56k ∥ 8.2k in parallel (best overall)
  await expect(rd.locator('#sStats .stat').nth(0).locator('.val')).toHaveText('7.5 kΩ');
  await expect(rd.locator('#sStats .stat').nth(1)).toContainText('6.8 kΩ 串 360 Ω');
  await expect(rd.locator('#sStats .stat').nth(2)).toContainText('56 kΩ ∥ 8.2 kΩ');
  await expect(rd.locator('#sTbl tbody tr')).toHaveCount(12);
  await expect(rd.locator('#sTbl tbody tr').first().locator('td').nth(2)).toHaveText('56 kΩ ∥ 8.2 kΩ');
  // every listed combination really gives its value, and the list is sorted by error
  const chk = await engine(page).evaluate(f => { const s = eval(f).afDivider.std, r = s.search(7150, { series: 'E24', lo: 10, hi: 1e6 }).list;
    return { ok: r.every(x => Math.abs((x.way === 'single' ? x.a : x.way === 'sum' ? x.a + x.b : x.a * x.b / (x.a + x.b)) - x.v) < 1e-9),
      sorted: r.every((x, i) => !i || Math.abs(r[i - 1].err) <= Math.abs(x.err)), e192: s.SERIES.E192.length, e192x: s.SERIES.E192[185],
      parse: ['4k7', '2R2', '100n', '10uF', '1.5M', 'x'].map(v => s.parse(v)) }; }, frame);
  expect(chk.ok).toBe(true); expect(chk.sorted).toBe(true);
  expect(chk.e192).toBe(192); expect(chk.e192x).toBe(9.2);
  expect(chk.parse.slice(0, 5).map(v => +v.toPrecision(6))).toEqual([4700, 2.2, 1e-7, 1e-5, 1.5e6]);
  expect(chk.parse[5]).toBeNaN();
  // engineering input; an unreadable value is flagged
  await rd.locator('#sTgt').fill('4k7');
  await expect(rd.locator('#sEcho')).toHaveText('= 4.7 kΩ');
  await expect(rd.locator('#sStats .stat').nth(0)).toContainText('+0.00%');
  await rd.locator('#sTgt').fill('abc');
  await expect(rd.locator('#sTgt')).toHaveAttribute('aria-invalid', 'true');
  // capacitors: parallel adds, series adds reciprocals
  await rd.getByRole('button', { name: '電容 F' }).click();
  await expect(rd.locator('#sTgt')).toHaveValue('5u');
  await expect(rd.locator('#sSumL')).toHaveText('兩顆並聯');
  await expect(rd.locator('#sStats .stat').nth(2)).toContainText('10 µF 串 10 µF');
  // the other modes still work
  await rd.getByRole('button', { name: '回授電壓' }).click();
  await expect(rd.locator('#stdView')).toBeHidden();
  await expect(rd.locator('#sR1')).toHaveText('35.7 kΩ');
  // English
  await rd.getByRole('button', { name: '標準值' }).click();
  await engine(page).evaluate(() => { document.documentElement.lang = 'en'; });
  await expect(rd.getByRole('button', { name: 'Std. values' })).toBeVisible();
  await expect(rd.locator('#sStats .stat').nth(1)).toContainText('Best parallel');
  await expect(rd.locator('#modeHint')).toContainText('closest standard value');
  await engine(page).evaluate(() => { document.documentElement.lang = 'zh-Hant'; });
  expect(errors).toEqual([]);
});
