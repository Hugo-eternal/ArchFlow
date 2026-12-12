// GT2 (user 2026-12-09: 使用者可以選擇用甘特圖／時間軸來起始時程規劃，自由切換顯示): 「時間軸｜甘特」 on the toolbar
// shows the same tasks as a Gantt chart: rows per lane, bars from the dates, the engine's conflicts in red,
// selection shared with the inspector, timeline-only tools hidden.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('Gantt view: switch, rows and bars from the same tasks, click selects, edits and undo redraw, back to the timeline', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  const seg = app.locator('.af2-cmdbar .v2f-viewseg'), gantt = app.locator('#view > .v2f-gantt');
  await expect(seg).toBeVisible();
  await expect(seg.locator('[data-view="timeline"]')).toHaveAttribute('aria-checked', 'true');
  await expect(gantt).toBeHidden();
  await engine(page).evaluate(() => { projectMeta.dirty = false; });
  await seg.locator('[data-view="gantt"]').click();
  await expect(gantt).toBeVisible();
  await expect(seg.locator('[data-view="gantt"]')).toHaveAttribute('aria-checked', 'true');
  expect(await engine(page).evaluate(() => [window.afScheduleView(), projectMeta.dirty])).toEqual(['gantt', true]);
  // timeline-only tools are hidden; adding tasks stays
  for (const cmd of ['auto', 'snap', 'fit', 'text']) await expect(app.locator(`.af2-cmdbar [data-cmd="${cmd}"]`)).toBeHidden();
  await expect(app.locator('.af2-cmdbar .v2f-datescale')).toBeHidden();
  await expect(app.locator('.af2-cmdbar [data-cmd="add"]')).toBeVisible();
  // one row and one bar per task, week scale by default
  const titles = await engine(page).evaluate(() => model.nodes.map(n => n.title));
  await expect(gantt.locator('.v2f-gt-names .row')).toHaveText(titles);
  await expect(gantt.locator('.v2f-gt-body g.v2f-gt-task')).toHaveCount(titles.length);
  await expect(gantt.locator('[data-zoom="week"]')).toHaveAttribute('aria-checked', 'true');
  // a bar is as long as its duration: 規劃 11/30–12/04 is 5 days at 9 px a day
  const first = gantt.locator('.v2f-gt-body g.v2f-gt-task').first().locator('rect').first();
  expect(Number(await first.getAttribute('width'))).toBe(5 * 9);
  await gantt.locator('[data-zoom="day"]').click();
  expect(Number(await first.getAttribute('width'))).toBe(5 * 22);
  // clicking a bar selects the task in the engine and the inspector
  await gantt.locator('.v2f-gt-body g.v2f-gt-task').nth(2).click();
  const id = await engine(page).evaluate(() => model.nodes[2].id);
  await expect.poll(() => engine(page).evaluate(() => selection?.id)).toBe(id);
  await expect(gantt.locator('.v2f-gt-names .row.sel')).toHaveText(titles[2]);
  await expect(app.locator('#af2-layer .af2-selbar')).toBeHidden();
  // an edit redraws the chart; a date conflict is red, as in 需注意; undo removes it and keeps the Gantt view
  await engine(page).evaluate(() => { const n = model.nodes[2]; n.startDate = model.nodes[1].startDate; render(); commit(); });
  await expect(gantt.locator('path[stroke="#B8321F"]')).toHaveCount(1);
  await app.getByRole('button', { name: '復原' }).click();
  await expect(gantt.locator('path[stroke="#B8321F"]')).toHaveCount(0);
  expect(await engine(page).evaluate(() => window.afScheduleView())).toBe('gantt');
  // back to the timeline
  await seg.locator('[data-view="timeline"]').click();
  await expect(gantt).toBeHidden();
  await expect(app.locator('.af2-cmdbar [data-cmd="auto"]')).toBeVisible();
  await expect(app.locator('#world .axis-task').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('Gantt view: a task without dates keeps its row', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '空白' });
  await app.locator('.af2-cmdbar [data-cmd="add"]').click();
  await engine(page).evaluate(() => { const n = model.nodes[0]; n.timeType = 'none'; n.startDate = n.endDate = n.deadline = ''; render(); commit(); });
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  const gantt = app.locator('#view > .v2f-gantt');
  await expect(gantt.locator('.v2f-gt-names .row')).toHaveCount(1);
  await expect(gantt.locator('text.unset')).toHaveText('未設日期');
  expect(errors).toEqual([]);
});

test('Gantt view: an architecture design has no view switch', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '架構圖', start: '範本' });
  await expect(app.locator('.af2-cmdbar [data-cmd="explorer"]')).toBeVisible();
  await expect(app.locator('.af2-cmdbar .v2f-viewseg')).toBeHidden();
  await expect(app.locator('#view > .v2f-gantt')).toBeHidden();
  expect(errors).toEqual([]);
});

// DV3 (design review 2026-12-11): a bar too short for its label (規劃, 5 days at 9 px) puts the label after the bar,
// where the dependency arrow turns down 7 px past the bar's end: the line ran through "5". The label now starts after it.
test('DV3: an outside bar label is clear of its dependency arrow', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  await engine(page).evaluate(() => window.afScheduleView('gantt'));
  const gantt = app.locator('#view > .v2f-gantt');
  await expect(gantt.locator('.v2f-gt-body g.v2f-gt-task')).toHaveCount(5);
  const r = await engine(page).evaluate(() => {
    const g = document.querySelector('#view > .v2f-gantt .v2f-gt-body g.v2f-gt-task'), t = g.querySelector('text'), bar = g.querySelector('rect').getBBox();
    // the arrow that leaves this bar: its path starts at the bar's end, on the bar's centre line
    const end = bar.x + bar.width, cy = bar.y + bar.height / 2;
    const arrow = [...document.querySelectorAll('#view > .v2f-gantt .v2f-gt-body path[marker-end]')].find(p => { const m = p.getAttribute('d').match(/^M([\d.]+) ([\d.]+)H([\d.]+)V/); return m && Math.abs(+m[1] - end) < 1.5 && Math.abs(+m[2] - cy) < 1.5; });
    const turn = +arrow.getAttribute('d').match(/H([\d.]+)V/)[1];
    return { label: t.textContent, left: t.getBBox().x, turn, inside: t.getBBox().x < end };
  });
  expect(r.label).toBe('5 天');
  expect(r.inside).toBe(false);
  expect(r.left).toBeGreaterThan(r.turn + 3);
  expect(errors).toEqual([]);
});
