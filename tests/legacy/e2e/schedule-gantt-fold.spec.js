// GT7 (user 2026-12-09: 收折空白期, 4 weeks by default and adjustable): periods with no task become a narrow break that
// opens on a click; the switch and the threshold are kept with the design; a drag stops at a break.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

async function longPlan(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  // 開發 ends 2027-09-30, 測試 starts 2028-01-10: about 14 weeks with nothing running
  await engine(page).evaluate(() => {
    const d = [['2026-12-01', '2027-01-15'], ['2027-01-18', '2027-04-30'], ['2027-05-03', '2027-09-30'], ['2028-01-10', '2028-03-31'], ['2028-04-03', '2028-05-12']];
    model.nodes.forEach((n, i) => { n.timeType = 'range'; [n.startDate, n.endDate] = d[i]; n.afMilestone = false; });
    render(); commit();
  });
  return { app, errors };
}

test('fold empty periods: switch and threshold, a break with its length, open and fold again, kept with the design', async ({ page }) => {
  const { app, errors } = await longPlan(page);
  const btn = app.locator('.af2-cmdbar .v2f-gt-foldbtn'), weeks = app.locator('.af2-cmdbar .v2f-gt-foldwk input');
  await expect(btn).toBeHidden();                                        // timeline view: not there
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  const gantt = app.locator('#view > .v2f-gantt');
  await gantt.locator('[data-zoom="month"]').click();
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
  await expect(weeks).toBeHidden();
  const width = async () => Number(await gantt.locator('.v2f-gt-body svg').getAttribute('width'));
  const full = await width(), steps = await engine(page).evaluate(() => past.length);
  await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  await expect(weeks).toHaveValue('4');
  const breaks = gantt.locator('.v2f-gt-head .v2f-gt-fold:not(.is-open)');
  await expect(breaks).toHaveCount(1);
  await expect(breaks.first()).toContainText('14 週');
  const folds = await engine(page).evaluate(() => window.afGanttFold.folds());
  expect(folds).toHaveLength(1);
  expect(await width()).toBe(full - (folds[0].len * 3 - 44));            // the folded days are gone, a 44 px break instead
  // the label after the break says where the chart is
  await expect(gantt.locator('.v2f-gt-head')).toContainText('2028 年');
  // kept with the design, not an undo step
  expect(await engine(page).evaluate(() => [projectData().designs[0].gantt, past.length])).toEqual([{ zoom: 'month', fold: { on: true, weeks: 4 } }, steps]);
  // a higher threshold than the gap: nothing folds; back to 8 weeks: it folds again
  await weeks.fill('20'); await weeks.press('Enter');
  await expect(breaks).toHaveCount(0);
  await weeks.fill('8'); await weeks.press('Enter');
  await expect(breaks).toHaveCount(1);
  expect(await engine(page).evaluate(() => window.afGanttSettings().fold)).toEqual({ on: true, weeks: 8 });
  // an out-of-range value is put back
  await weeks.fill('99'); await weeks.press('Enter');
  await expect(weeks).toHaveValue('8');
  // open the break, then fold it again
  await breaks.first().click();
  await expect(gantt.locator('.v2f-gt-head .v2f-gt-fold.is-open')).toContainText('收起');
  expect(await width()).toBe(full);
  await gantt.locator('.v2f-gt-head .v2f-gt-fold.is-open').click();
  await expect(breaks).toHaveCount(1);
  // the export shows the break and says so
  const svg = await engine(page).evaluate(() => exportSvgDocument(false).source);
  expect(svg).toContain('圖中有收折的空白期');
  expect(svg).toContain('v2f-gt-fold');
  // off again
  await btn.click();
  await expect(breaks).toHaveCount(0);
  expect(await width()).toBe(full);
  expect(errors).toEqual([]);
});

test('today is never folded, and a dragged bar stops at a break instead of entering it', async ({ page }) => {
  const { app, errors } = await longPlan(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  const gantt = app.locator('#view > .v2f-gantt');
  await gantt.locator('[data-zoom="month"]').click();
  await app.locator('.af2-cmdbar .v2f-gt-foldbtn').click();
  await expect(gantt.locator('.v2f-gt-head .v2f-gt-fold:not(.is-open)')).toHaveCount(1);   // redrawn on the next frame
  const f = (await engine(page).evaluate(() => window.afGanttFold.folds()))[0];
  const today = await engine(page).evaluate(() => { const t = new Date(); return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5; });
  expect(today < f.s || today > f.e).toBe(true);
  // drag 測試 (just right of the break) 30 days to the left: it stops right after the folded period
  const bar = gantt.locator('.v2f-gt-body g.v2f-gt-task').nth(3).locator('rect').first();
  await bar.scrollIntoViewIfNeeded();
  const b = await bar.boundingBox(), y = b.y + b.height / 2, x = b.x + b.width - 20;
  await page.mouse.move(x, y); await page.mouse.down();
  await page.mouse.move(x - 45, y, { steps: 5 }); await page.mouse.move(x - 90, y, { steps: 5 });
  await page.mouse.up();
  const start = await engine(page).evaluate(() => Date.parse(model.nodes[3].startDate) / 864e5);
  expect(start).toBe(f.e + 1);
  expect(await engine(page).evaluate(() => (Date.parse(model.nodes[3].endDate) - Date.parse(model.nodes[3].startDate)) / 864e5 + 1)).toBe(82);
  expect(errors).toEqual([]);
});
