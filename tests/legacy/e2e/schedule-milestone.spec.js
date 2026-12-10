// SD2 (時程設計評審 P1): one kind of milestone. 類型「一般任務｜◆ 里程碑（單日）」 leads 時間 instead of the old
// 未設定 / 截止日期 / 日期區間; a milestone has one date; a dated task can end in one; a deadline task of an older file
// counts as a milestone; switching keeps the dates.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('SD2: 類型 decides the dates; switching keeps them; an old deadline task is a milestone everywhere', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page), insp = app.locator('#inspector');
  const task = title => f.evaluate(t => { const n = model.nodes.find(n => n.title === t); return { type: n.timeType, s: n.startDate, e: n.endDate, d: n.deadline || '', ms: !!n.afMilestone }; }, title);
  await f.evaluate(() => select({ type: 'node', id: model.nodes.find(n => n.title === 'DVT 審查').id }));
  const time = insp.locator('.af2-tsec.is-time'), kind = time.getByRole('group', { name: '任務類型' });
  // a dated task that ends in a milestone: 一般任務 with the box ticked; the old time segment is gone
  await expect(kind.getByRole('button', { name: '一般任務' })).toHaveAttribute('aria-pressed', 'true');
  await expect(time.getByRole('checkbox', { name: '結束日為里程碑 ◆' })).toBeChecked();
  await expect(insp.locator('.af2-tseg')).toBeHidden();
  await expect(insp.getByRole('button', { name: '截止日期' })).toHaveCount(0);
  const before = await task('DVT 審查');
  expect(before).toMatchObject({ type: 'range', ms: true });
  // ◆ 里程碑（單日）: one date, the end date; the range stays in the file
  await kind.getByRole('button', { name: '◆ 里程碑（單日）' }).click();
  await expect(time.getByLabel('里程碑日期')).toHaveValue(before.e);
  await expect(time.getByLabel('開始日期')).toHaveCount(0);
  await expect(time.getByRole('checkbox')).toHaveCount(0);
  expect(await task('DVT 審查')).toEqual({ type: 'deadline', s: before.s, e: before.e, d: before.e, ms: true });
  // back to 一般任務: the range again
  await kind.getByRole('button', { name: '一般任務' }).click();
  await expect(time.getByLabel('開始日期')).toHaveValue(before.s);
  expect(await task('DVT 審查')).toMatchObject({ type: 'range', s: before.s, e: before.e, ms: false });

  // a deadline task from an older file (no flag): a milestone in the panel, on its card and in the overview
  await f.evaluate(() => { const n = model.nodes.find(n => n.title === 'EVT 驗證'); n.timeType = 'deadline'; n.deadline = '2027-01-22'; delete n.afMilestone; render(); select(null); });
  await expect(insp.locator('.af16-list')).toContainText('◆ EVT 驗證');
  const id = await f.evaluate(() => model.nodes.find(n => n.title === 'EVT 驗證').id);
  await expect(app.locator('#' + id + ' .af16-ms')).toHaveCount(1);
  await f.evaluate(id => select({ type: 'node', id }), id);
  await expect(kind.getByRole('button', { name: '◆ 里程碑（單日）' })).toHaveAttribute('aria-pressed', 'true');
  await expect(time.getByLabel('里程碑日期')).toHaveValue('2027-01-22');
  // no dates yet: the set-dates button is the empty state, in 時間
  await f.evaluate(() => { const n = model.nodes.find(n => n.title === 'PVT 量產準備'); n.timeType = 'none'; render(); select({ type: 'node', id: n.id }); });
  await expect(time.getByRole('button', { name: '＋ 設定日期區間' })).toBeVisible();
  expect(errors).toEqual([]);
});
