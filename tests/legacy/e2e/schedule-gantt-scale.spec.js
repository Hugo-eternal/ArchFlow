// GT6 (user 2026-12-09: 長遠規劃也不至於太大): the Gantt chart has 日｜週｜月｜季 scales; the scale is kept with the design.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('Gantt scales: day, week, month and quarter keep bars proportional; month and quarter label years; kept with the design', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  // a plan of about a year and a half
  await engine(page).evaluate(() => {
    const d = [['2026-12-01', '2027-01-15'], ['2027-01-18', '2027-04-30'], ['2027-05-03', '2027-09-30'], ['2028-01-10', '2028-03-31'], ['2028-04-03', '2028-05-12']];
    model.nodes.forEach((n, i) => { n.timeType = 'range'; [n.startDate, n.endDate] = d[i]; n.afMilestone = false; });
    render(); commit();
  });
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  const gantt = app.locator('#view > .v2f-gantt'), zoom = gantt.getByRole('radiogroup', { name: '時間刻度' });
  await expect(zoom.getByRole('radio')).toHaveText(['日', '週', '月', '季']);
  await expect(zoom.getByRole('radio', { name: '週' })).toHaveAttribute('aria-checked', 'true');
  const first = gantt.locator('.v2f-gt-body g.v2f-gt-task').first().locator('rect').first(), width = async () => Number(await first.getAttribute('width'));
  const chart = gantt.locator('.v2f-gt-body svg'), chartWidth = async () => Number(await chart.getAttribute('width'));
  expect(await width()).toBe(46 * 9);                                    // 規劃 12/01–01/15 is 46 days
  const weekW = await chartWidth();
  await zoom.getByRole('radio', { name: '月' }).click();
  expect(await width()).toBe(46 * 3);
  await expect(gantt.locator('.v2f-gt-head')).toContainText('2027 年');
  await expect(gantt.locator('.v2f-gt-head')).toContainText('5 月');
  await zoom.getByRole('radio', { name: '季' }).click();
  expect(await width()).toBe(46);
  await expect(gantt.locator('.v2f-gt-head')).toContainText('Q3');
  await expect(gantt.locator('.v2f-gt-head')).toContainText('2028 年');
  // the whole plan fits: far narrower than at the week scale, and inside the visible chart
  const quarterW = await chartWidth();
  expect(quarterW * 5).toBeLessThan(weekW);
  expect(quarterW).toBeLessThan(await gantt.evaluate(el => el.clientWidth));
  // kept with the design, not an undo step; back in the timeline and again in the Gantt view it is still 季
  expect(await engine(page).evaluate(() => [window.afGanttSettings().zoom, projectData().designs[0].gantt])).toEqual(['quarter', { zoom: 'quarter' }]);
  const steps = await engine(page).evaluate(() => past.length);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="timeline"]').click();
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  await expect(zoom.getByRole('radio', { name: '季' })).toHaveAttribute('aria-checked', 'true');
  expect(await engine(page).evaluate(() => past.length)).toBe(steps);
  // the export uses the same scale
  expect(await engine(page).evaluate(() => exportSvgDocument(false).source)).toContain('Q3');
  expect(errors).toEqual([]);
});
