// SD2 → SD7 (時程設計評審 P1, 重評): one way to mark a milestone — 「◆ 標為里程碑（取結束日）」 in 時間 — and a
// milestone reads as its end date everywhere (task list, Gantt, overview). The old 未設定 / 截止日期 / 日期區間 segment
// and SD2's 類型 segment are gone. A deadline task of an older file is a one-day milestone; unticking makes it a
// one-day range. Ticking and unticking keep the dates.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('SD7: one milestone box; the end date everywhere; dates kept; an old deadline task is a one-day milestone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page), insp = app.locator('#inspector'), time = insp.locator('.af2-tsec.is-time');
  const task = title => f.evaluate(t => { const n = model.nodes.find(n => n.title === t); return { type: n.timeType, s: n.startDate, e: n.endDate, d: n.deadline || '', ms: !!n.afMilestone }; }, title);
  const box = time.getByRole('checkbox', { name: '◆ 標為里程碑（取結束日）' });
  const navDate = title => app.locator('#nodeList .schedule-navitem', { hasText: title }).locator('.schedule-navdate');
  await f.evaluate(() => select({ type: 'node', id: model.nodes.find(n => n.title === 'DVT 審查').id }));
  // one box, no type segment, no old time segment
  await expect(box).toBeChecked();
  await expect(insp.getByRole('group', { name: '任務類型' })).toHaveCount(0);
  await expect(insp.locator('.af2-tseg')).toBeHidden();
  const before = await task('DVT 審查');
  expect(before).toMatchObject({ type: 'range', ms: true });
  // the end date everywhere: task list, Gantt label, overview
  const md = before.e.slice(5).replace('-', '/');
  await expect(navDate('DVT 審查')).toHaveText('◆ ' + before.e.replace(/-/g, '/'));
  await f.evaluate(() => select(null));
  await expect(insp.locator('.af16-list')).toContainText('◆ DVT 審查');
  await f.evaluate(() => window.afScheduleView('gantt'));
  const id = await f.evaluate(() => model.nodes.find(n => n.title === 'DVT 審查').id);
  await expect(app.locator(`#view > .v2f-gantt g.v2f-gt-task[data-id="${id}"] text`)).toHaveText(md);
  await f.evaluate(() => window.afScheduleView('timeline'));
  // untick and tick: the range stays
  await f.evaluate(id => select({ type: 'node', id }), id);
  await box.click();
  await expect.poll(() => task('DVT 審查')).toMatchObject({ type: 'range', s: before.s, e: before.e, ms: false });
  await expect(navDate('DVT 審查')).toHaveText(before.s.replace(/-/g, '/') + ' → ' + before.e.replace(/-/g, '/'));
  await box.click();
  await expect.poll(() => task('DVT 審查')).toMatchObject({ type: 'range', s: before.s, e: before.e, ms: true });

  // a deadline task from an older file (no flag): a one-day milestone with one date field; unticking makes a one-day range
  await f.evaluate(() => { const n = model.nodes.find(n => n.title === 'EVT 驗證'); n.timeType = 'deadline'; n.deadline = '2027-01-22'; delete n.afMilestone; delete n.startDate; delete n.endDate; render(); select({ type: 'node', id: n.id }); });
  await expect(box).toBeChecked();
  await expect(time.getByLabel('里程碑日期')).toHaveValue('2027-01-22');
  await expect(navDate('EVT 驗證')).toHaveText('◆ 2027/01/22');
  await box.click();
  await expect.poll(() => task('EVT 驗證')).toMatchObject({ type: 'range', s: '2027-01-22', e: '2027-01-22', ms: false });
  await expect(time.getByLabel('開始日期')).toHaveValue('2027-01-22');
  // no dates yet: the set-dates button is the empty state; the box is there too
  await f.evaluate(() => { const n = model.nodes.find(n => n.title === 'PVT 量產準備'); n.timeType = 'none'; render(); select({ type: 'node', id: n.id }); });
  await expect(time.getByRole('button', { name: '＋ 設定日期區間' })).toBeVisible();
  await expect(box).not.toBeChecked();
  expect(errors).toEqual([]);
});
