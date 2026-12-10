// KD1 (使用者 2026-12-10: 時程有時候不是連續，而是獨立時間點組成): key dates live beside the tasks in the design —
// kept by undo, save and open — and are drawn as a 「關鍵日期」 row in the Gantt chart and its export, with a category
// legend. KD9: the timeline does not show them, and a date past the tasks is named at the row's end instead of
// stretching the scale.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

const DATES = [['客戶 Gate 2', '2026-10-30', 'customer'], ['認證送件', '2026-11-20', 'verify'], ['樣品寄出', '2026-11-24', 'ship'], ['客戶 Gate 3', '2027-01-26', 'customer'], ['Touch Taiwan', '2027-06-30', 'prod']];

test('KD1 / KD9: key dates in the Gantt chart (not the timeline); a late one does not stretch the scale; undo, save and open keep them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page);
  await expect(app.locator('#inspector .af16-overview')).toBeVisible();
  const lanes = await f.evaluate(() => new Set(model.nodes.map(n => n.graphLane || 0)).size);
  expect(await f.evaluate(() => window.afKeyDates.cats().map(c => c.name))).toEqual(['客戶', '生產', '出貨', '正式驗證']);
  await f.evaluate(() => window.afScheduleView('gantt'));
  const gantt = app.locator('#view > .v2f-gantt');
  const w0 = await f.evaluate(() => window.afGanttSvg().width);
  await f.evaluate(ds => { for (const [title, date, cat] of ds) window.afKeyDates.add({ title, date, cat }); }, DATES);
  const items = gantt.locator('g.v2f-gt-kd');
  // KD9: the timeline draws none of them; the work streams are unchanged
  expect(await f.evaluate(() => document.querySelectorAll('#edges .v2f-kd, #edges .v2f-kd-item').length)).toBe(0);
  expect(await f.evaluate(() => new Set(model.nodes.map(n => n.graphLane || 0)).size)).toBe(lanes);
  // Gantt: the dates inside the tasks' span are drawn; Touch Taiwan (06/30) is after every task: named at the row's end,
  // and the scale and the export keep the width of the tasks alone
  await expect(items).toHaveCount(4);
  await expect(gantt.locator('.v2f-gt-kdout')).toHaveCount(1);
  await expect(gantt.locator('.v2f-gt-kdout text')).toHaveText('→ 06/30 Touch Taiw…');
  expect(await f.evaluate(() => window.afGanttSvg().width)).toBe(w0);
  // undo takes the last one back
  await f.evaluate(() => undo());
  await expect(gantt.locator('.v2f-gt-kdout')).toHaveCount(0);
  await f.evaluate(() => redo());
  await expect(gantt.locator('.v2f-gt-kdout')).toHaveCount(1);
  // save and open: kept and cleaned (a bad date or a duplicate id is dropped)
  const kept = await f.evaluate(() => {
    const raw = JSON.parse(JSON.stringify(model));
    raw.keyDates.push({ id: 'bad', title: 'x', date: '2027-13-40' }, { ...raw.keyDates[0] });
    return validateDiagram(raw).keyDates.map(k => [k.title, k.date, k.cat, k.status]);
  });
  expect(kept).toEqual(DATES.map(([t, d, c]) => [t, d, c, 'todo']));
  // the timeline export carries no key dates (KD9)
  await f.evaluate(() => window.afScheduleView('timeline'));
  const tl = await f.evaluate(() => exportSvgDocument(false));
  expect(tl.source).not.toContain('v2f-kd');
  // Gantt: a 關鍵日期 row on top, a line per date, the legend lists the categories
  await f.evaluate(() => window.afScheduleView('gantt'));
  await expect(gantt.locator('.v2f-gt-names .grp.kd')).toHaveText('關鍵日期');
  await expect(gantt.locator('.v2f-gt-names > *').first()).toHaveClass(/kd/);
  const gx = await f.evaluate(() => exportSvgDocument(false).source);
  expect(gx).not.toContain('6 月');                              // the scale ends with the tasks
  expect(gx).toContain('→ 06/30 Touch Taiw…');
  for (const n of ['關鍵日期 · 客戶', '關鍵日期 · 生產']) expect(gx.slice(gx.indexOf('v2f-gx-legend'))).toContain('>' + n + '</text>');
  // without key dates nothing changes
  await f.evaluate(() => { for (const k of window.afKeyDates.list()) window.afKeyDates.remove(k.id); });
  await expect(gantt.locator('.v2f-gt-names .grp.kd')).toHaveCount(0);
  expect(await f.evaluate(() => 'keyDates' in model)).toBe(false);
  expect(errors).toEqual([]);
});
