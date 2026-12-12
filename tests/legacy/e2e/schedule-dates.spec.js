// SD8 (時程重評 P1): a date that would end a task before it starts moves the other end too and keeps the duration —
// in the panel and in the date on the card — with one message saying so. A reversed range from an older file is one
// problem in 需注意 (not also 已過結束日), and the panel no longer adds a second line about it.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

const span = (f, title) => f.evaluate(t => { const n = model.nodes.find(n => n.title === t); return [n.startDate, n.endDate]; }, title);

test('SD8: an end before the start (or a start after the end) keeps the duration and says so once', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page), insp = app.locator('#inspector'), notice = app.locator('#notice');
  await expect(insp.locator('.af16-overview')).toBeVisible();
  // the template's dates start from the current week (2026-11-16..12-11 when this was written): only its 26 days matter here
  const [s0, e0] = await span(f, '電路設計');
  expect((Date.parse(e0) - Date.parse(s0)) / 864e5 + 1).toBe(26);
  await f.evaluate(() => select({ type: 'node', id: model.nodes.find(n => n.title === '電路設計').id }));
  // panel: an end date before the start
  await insp.getByLabel('結束日期').fill('2026-11-01');
  await insp.getByLabel('結束日期').dispatchEvent('change');
  await expect.poll(() => span(f, '電路設計')).toEqual(['2026-10-07', '2026-11-01']);
  await expect(notice).toContainText('結束日早於開始日：開始日一併移到 2026/10/07，工期維持 26 天。');
  await expect(insp.locator('.af16-issue', { hasText: '結束日早於開始日' })).toHaveCount(0);
  await expect(insp.locator('p.info')).toHaveCount(0);
  // panel: a start date after the end
  await insp.getByLabel('開始日期').fill('2027-01-10');
  await insp.getByLabel('開始日期').dispatchEvent('change');
  await expect.poll(() => span(f, '電路設計')).toEqual(['2027-01-10', '2027-02-04']);
  await expect(notice).toContainText('開始日晚於結束日：結束日一併移到 2027/02/04，工期維持 26 天。');
  // a date inside the range changes only that end, quietly
  await insp.getByLabel('結束日期').fill('2027-01-20');
  await insp.getByLabel('結束日期').dispatchEvent('change');
  await expect.poll(() => span(f, '電路設計')).toEqual(['2027-01-10', '2027-01-20']);
  // the date on the card: the same rule (it used to collapse the task to one day)
  const id = await f.evaluate(() => model.nodes.find(n => n.title === 'EVT 驗證').id);   // 2027/01/04 → 2027/01/22, 19 days
  await f.evaluate(id => { const n = model.nodes.find(x => x.id === id); camera = { ...camera, x: -n.x + 200, y: -n.y + 200 }; applyCamera(); }, id);
  await app.locator(`#${id} .axis-date time`).nth(1).dblclick();
  const edit = app.locator('.af16-date-edit');
  await expect(edit).toBeVisible();
  await edit.fill('2026-12-31');
  await edit.press('Enter');
  await expect.poll(() => span(f, 'EVT 驗證')).toEqual(['2026-12-13', '2026-12-31']);
  await expect(notice).toContainText('開始日一併移到 2026/12/13，工期維持 19 天。');
  // a reversed range from an older file: one entry in 需注意, not also overdue; no extra line in the panel
  // (需求凍結: no predecessor, dates in the past, marked not done — before SD8 it was also 已過結束日)
  await f.evaluate(() => { const n = model.nodes.find(n => n.title === '需求凍結'); n.startDate = '2026-10-23'; n.endDate = '2026-10-12'; n.afStatus = 'todo'; render(); select({ type: 'node', id: n.id }); });
  await expect(insp.locator('.af16-issue')).toHaveText(['⚠ 結束日早於開始日']);
  await expect(insp.locator('p.info')).toHaveCount(0);
  expect(errors).toEqual([]);
});
