// KD1 (使用者 2026-12-10: 時程有時候不是連續，而是獨立時間點組成): key dates live beside the tasks in the design —
// kept by undo, save and open — and are drawn as lines through the timeline (names above the cards, no extra rows),
// as a 「關鍵日期」 row in the Gantt chart, and in both exports with a category legend.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

const DATES = [['客戶 Gate 2', '2026-10-30', 'customer'], ['認證送件', '2026-11-20', 'reg'], ['樣品寄出', '2026-11-24', 'ship'], ['客戶 Gate 3', '2027-01-26', 'customer'], ['Touch Taiwan', '2027-06-30', 'show']];

test('KD1: key dates on the timeline, in the Gantt chart and in both exports; undo, save and open keep them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page);
  await expect(app.locator('#inspector .af16-overview')).toBeVisible();
  const lanes = await f.evaluate(() => new Set(model.nodes.map(n => n.graphLane || 0)).size);
  expect(await f.evaluate(() => window.afKeyDates.cats().map(c => c.name))).toEqual(['客戶', '法規', '出貨', '內部審查', '展覽']);
  await f.evaluate(ds => { for (const [title, date, cat] of ds) window.afKeyDates.add({ title, date, cat }); }, DATES);
  // timeline: one line per date, names above the cards, no new rows (work streams unchanged)
  const items = app.locator('#edges g.v2f-kd .v2f-kd-item');
  await expect(items).toHaveCount(5);
  await expect(app.locator('#edges g.v2f-kd text')).toHaveText(DATES.map(d => d[0]).sort((a, b) => DATES.find(x => x[0] === a)[1] < DATES.find(x => x[0] === b)[1] ? -1 : 1));
  expect(await f.evaluate(() => new Set(model.nodes.map(n => n.graphLane || 0)).size)).toBe(lanes);
  const pos = await f.evaluate(() => {
    const x = t => +document.querySelector(`#edges g.v2f-kd-item[data-kd="${model.keyDates.find(k => k.title === t).id}"] line`).getAttribute('x1');
    const ax = t => model.nodes.find(n => n.title === t).axisX, top = Math.min(...model.nodes.map(n => n.y));
    const labelY = Math.max(...[...document.querySelectorAll('#edges g.v2f-kd text')].map(t => +t.getAttribute('y')));
    return { g2: x('客戶 Gate 2'), arch: ax('系統架構設計'), circuit: ax('電路設計'), labelY, top };
  });
  expect(pos.g2).toBeGreaterThan(pos.arch);                     // 10/30 lies between 10/26 and 11/16 on the axis
  expect(pos.g2).toBeLessThan(pos.circuit);
  expect(pos.labelY).toBeLessThan(pos.top);                     // names above the cards
  // undo takes the last one back
  await f.evaluate(() => undo());
  await expect(items).toHaveCount(4);
  await f.evaluate(() => redo());
  await expect(items).toHaveCount(5);
  // save and open: kept and cleaned (a bad date or a duplicate id is dropped)
  const kept = await f.evaluate(() => {
    const raw = JSON.parse(JSON.stringify(model));
    raw.keyDates.push({ id: 'bad', title: 'x', date: '2027-13-40' }, { ...raw.keyDates[0] });
    return validateDiagram(raw).keyDates.map(k => [k.title, k.date, k.cat, k.status]);
  });
  expect(kept).toEqual(DATES.map(([t, d, c]) => [t, d, c, 'todo']));
  // timeline export: the lines, the names and the legend, all inside the picture
  const tl = await f.evaluate(() => exportSvgDocument(false));
  expect(tl.source).toContain('v2f-kd');
  for (const n of ['客戶 Gate 2', '關鍵日期', '客戶', '法規', '出貨', '展覽']) expect(tl.source).toContain('>' + n + '</text>');
  const inside = await page.evaluate(src => {
    const d = document.createElement('div'); d.innerHTML = src; document.body.append(d);
    const svg = d.querySelector('svg'), vb = svg.viewBox.baseVal, b = svg.querySelector('g.v2f-kd').getBBox(); d.remove();
    return b.x >= vb.x && b.y >= vb.y && b.x + b.width <= vb.x + vb.width && b.y + b.height <= vb.y + vb.height;
  }, tl.source);
  expect(inside).toBe(true);
  // Gantt: a 關鍵日期 row on top, a line per date, the scale reaches the last date
  await f.evaluate(() => window.afScheduleView('gantt'));
  const gantt = app.locator('#view > .v2f-gantt');
  await expect(gantt.locator('.v2f-gt-names .grp.kd')).toHaveText('關鍵日期');
  await expect(gantt.locator('.v2f-gt-names > *').first()).toHaveClass(/kd/);
  await expect(gantt.locator('g.v2f-gt-kd')).toHaveCount(5);
  const gx = await f.evaluate(() => exportSvgDocument(false).source);
  expect(gx).toContain('6 月');                                  // Touch Taiwan (06/30) is after every task
  for (const n of ['關鍵日期 · 客戶', '關鍵日期 · 展覽']) expect(gx.slice(gx.indexOf('v2f-gx-legend'))).toContain('>' + n + '</text>');
  // without key dates nothing changes
  await f.evaluate(() => { for (const k of window.afKeyDates.list()) window.afKeyDates.remove(k.id); });
  await expect(gantt.locator('.v2f-gt-names .grp.kd')).toHaveCount(0);
  expect(await f.evaluate(() => 'keyDates' in model)).toBe(false);
  expect(errors).toEqual([]);
});
