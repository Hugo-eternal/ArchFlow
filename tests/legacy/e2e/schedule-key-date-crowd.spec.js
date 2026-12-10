// KD7 (使用者 2026-12-10, 做法 C, then 三層、最多 5 個字): key dates a few days apart in the Gantt chart. A name shows at
// most five characters (letters count half) and 「…」; each date goes on the first of three levels where it fits; when
// none does, the dates form a group named after its last date with a 「+N」 chip. No name is dropped without a trace,
// and every ◆ stays on its own date. The export draws the same.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

async function gantt(page, dates) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);
  const f = engine(page);
  const ids = await f.evaluate(ds => ds.map(([title, date, cat]) => window.afKeyDates.add({ title, date, cat })), dates);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  const g = app.locator('#view > .v2f-gantt');
  await expect(g.locator('g.v2f-gt-kd')).toHaveCount(dates.length);
  return { app, errors, f, g, ids };
}
const labels = g => g.locator('.v2f-gt-kdlab:not(.v2f-gt-kdmore)').evaluateAll(l => l.map(e => ({ kd: e.dataset.kd, text: e.querySelector('text').textContent, x: +e.querySelector('text').getAttribute('x'), y: +e.querySelector('text').getAttribute('y') })));
const marks = g => g.locator('g.v2f-gt-kd').evaluateAll(l => Object.fromEntries(l.map(e => { const d = e.querySelector('path:last-of-type').getAttribute('d').match(/^M([\d.]+) ([\d.]+)/); return [e.dataset.kd, { x: +d[1], y: +d[2] + 7 }]; })));

test('KD7: dates a day or two apart: names of at most five characters on up to three levels; the row grows only then', async ({ page }) => {
  const { errors, g, ids } = await gantt(page, [['新關鍵日期', '2026-12-09', 'customer'], ['正式驗證送樣', '2026-12-11', 'verify'], ['客戶 Gate 2', '2026-12-12', 'customer']]);
  const ls = await labels(g), ms = await marks(g);
  expect(ls.map(l => l.text)).toEqual(['新關鍵日期', '正式驗證送…', '客戶 Gate…']);   // five characters; a letter or space counts half
  await expect(g.locator(`.v2f-gt-kdlab[data-kd="${ids[1]}"] title`)).toContainText('正式驗證送樣');
  expect([ls[1].y - ls[0].y, ls[2].y - ls[0].y]).toEqual([22, 44]);     // the second and third levels
  for (const l of ls) { expect(l.x - ms[l.kd].x).toBe(11); expect(Math.abs(l.y - 4 - ms[l.kd].y)).toBeLessThan(1); }   // right after its own ◆
  await expect(g.locator('.v2f-gt-names .grp.kd')).toHaveCSS('height', '74px');
  // fewer dates, fewer levels
  await engine(page).evaluate(id => window.afKeyDates.remove(id), ids[2]);
  await expect(g.locator('.v2f-gt-names .grp.kd')).toHaveCSS('height', '52px');
  await engine(page).evaluate(id => window.afKeyDates.remove(id), ids[1]);
  await expect(g.locator('.v2f-gt-names .grp.kd')).toHaveCSS('height', '30px');
  expect(errors).toEqual([]);
});

test('KD7: five dates in a week: a group named after its last date with +N; the chip selects the earliest; the export has the same', async ({ page }) => {
  const D = [['客戶 Gate 2', '2026-12-08', 'customer'], ['EVT 送樣', '2026-12-09', 'ship'], ['可靠度驗證', '2026-12-10', 'verify'], ['試產開始', '2026-12-11', 'prod'], ['樣品 B', '2026-12-12', 'ship']];
  const { app, errors, f, g, ids } = await gantt(page, D);
  const ls = await labels(g), ms = await marks(g);
  const chip = g.locator('.v2f-gt-kdmore');
  await expect(chip).toHaveCount(1);
  const n = +(await chip.locator('text').textContent()).slice(1);
  expect(ls.length + n).toBe(D.length);                                 // every date is named or counted
  for (const l of ls) expect(l.x).toBeGreaterThan(ms[l.kd].x);           // each name after its own ◆
  for (const id of ids) expect(ms[id]).toBeTruthy();                     // every ◆ is drawn
  const earliest = await chip.getAttribute('data-kd');
  expect(D[ids.indexOf(earliest)][0]).not.toBe(ls.find(l => l.kd === earliest)?.text);
  await expect(chip.locator('title')).not.toBeEmpty();
  await chip.click();
  await expect(app.locator('#inspector .v2f-kd-panel strong')).toHaveText(D[ids.indexOf(earliest)][0]);
  // the export: the same chip, the names column as tall as the row
  const svg = await f.evaluate(() => exportSvgDocument().source);
  expect(svg).toContain('v2f-gt-kdmore');
  expect(svg).toContain('>+' + n + '</text>');
  expect(errors).toEqual([]);
});
