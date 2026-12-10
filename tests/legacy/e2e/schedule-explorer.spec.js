// SD5 (時程設計評審 P2): the task list on the left reads like the Gantt chart — grouped by work stream (a header with
// the stream's colour and name), a status dot on each task; searching keeps the header of a stream with a match.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('SD5: the task list is grouped by work stream with status dots; search keeps the matching groups', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page), list = app.locator('#nodeList');
  // the shell focuses the project name just after creating; let that happen before typing anywhere
  await expect(app.locator('#inspector .af16-overview')).toBeVisible();
  await expect.poll(() => f.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName)).not.toBe('專案名稱');
  const rows = await f.evaluate(() => window.afGantt.rows().map(r => ({ name: r.name, color: r.color, titles: r.tasks.map(t => t.title) })));
  // the same groups and order as the Gantt chart
  await expect(list.locator('.schedule-navgroup')).toHaveText(rows.map(r => r.name));
  const order = await list.locator('.schedule-navitem .schedule-navtitle').allTextContents();
  expect(order).toEqual(rows.flatMap(r => r.titles));
  const swatch = await list.locator('.schedule-navgroup').nth(1).locator('i').evaluate(i => getComputedStyle(i).backgroundColor);
  expect(swatch).toBe('rgb(' + [1, 3, 5].map(k => parseInt(rows[1].color.slice(k, k + 2), 16)).join(', ') + ')');
  // status dots
  const dot = t => list.locator('.schedule-navitem', { hasText: t }).first().evaluate(b => [b.dataset.status, getComputedStyle(b.querySelector('.schedule-navtitle'), '::before').backgroundColor]);
  await f.evaluate(() => { model.nodes.find(n => n.title === '電路設計').afStatus = 'doing'; render(); });
  await expect.poll(() => dot('電路設計')).toEqual(['doing', 'rgb(43, 92, 138)']);
  // search: only the matching task and its group header
  // (the shell can still replace the search box for a moment after the project opens: type again until it holds)
  const search = app.getByRole('searchbox', { name: '搜尋任務或元件' });
  await expect(async () => { await search.fill('驅動'); await expect(list.locator(':scope > :visible')).toHaveCount(2, { timeout: 1000 }); }).toPass();
  await expect(list.locator('.schedule-navgroup:visible')).toHaveText([rows.find(r => r.titles.includes('驅動程式開發')).name]);
  await search.fill('');
  await expect(list.locator('.schedule-navgroup:visible')).toHaveCount(rows.length);
  expect(errors).toEqual([]);
});

test('SD5: one work stream has no group header', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  await expect(app.locator('#nodeList .schedule-navitem').first()).toBeVisible();
  expect(await engine(page).evaluate(() => new Set(model.nodes.map(n => n.graphLane || 0)).size)).toBe(1);
  await expect(app.locator('#nodeList .schedule-navgroup')).toHaveCount(0);
  expect(errors).toEqual([]);
});
