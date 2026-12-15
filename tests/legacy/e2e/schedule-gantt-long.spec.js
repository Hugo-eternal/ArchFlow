// CR3 (新功能評審 P1): a long plan in the Gantt view — 適合畫面 (F, ⛶ next to the scale, the command palette) picks the scale that shows
// every task, bars outside the view leave 「→ 日期」 / 「← 日期」 at the edge of their row, the task list on the left is
// closed while the Gantt view is on, the grid fills the width, the timeline underneath is inert, and an empty schedule
// shows a card with 新增起點.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

async function productPlan(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();          // five months, three work streams
  await app.getByRole('button', { name: '建立專案' }).click();
  return { app, errors, gantt: app.locator('#view > .v2f-gantt') };
}

test('CR3: the left panel closes in the Gantt view and the timeline underneath is inert; both come back', async ({ page }) => {
  const { app, errors } = await productPlan(page);
  const explorer = app.locator('.af2-cmdbar [data-cmd="explorer"]');
  await expect(explorer).toHaveAttribute('aria-pressed', 'true');
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  await expect(explorer).toHaveAttribute('aria-pressed', 'false');
  expect(await engine(page).evaluate(() => [document.getElementById('world').inert, document.querySelector('#view > .v2f-gantt').inert])).toEqual([true, false]);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="timeline"]').click();
  await expect(explorer).toHaveAttribute('aria-pressed', 'true');
  expect(await engine(page).evaluate(() => [...document.getElementById('view').children].some(c => c.inert))).toBe(false);
  // opened again by hand in the Gantt view, it stays open
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  await expect(explorer).toHaveAttribute('aria-pressed', 'false');
  await explorer.click();
  await expect(explorer).toHaveAttribute('aria-pressed', 'true');
  await app.locator('[data-zoom="month"]').click();
  await expect(explorer).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('CR3: 適合畫面 picks the scale that shows every task; marks lead to bars outside the view; the grid fills the width', async ({ page }) => {
  const { app, errors, gantt } = await productPlan(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  await gantt.locator('[data-zoom="day"]').click();
  await expect(gantt.locator('[data-zoom="day"]')).toHaveAttribute('aria-checked', 'true');
  // the grid runs to the right edge
  const fill = await engine(page).evaluate(() => { const b = document.querySelector('#view > .v2f-gantt'); return [b.scrollWidth, b.clientWidth]; });
  expect(fill[0]).toBeGreaterThanOrEqual(fill[1]);
  // bars outside the view: → start date at the right edge, ← end date at the left edge
  await engine(page).evaluate(() => { document.querySelector('#view > .v2f-gantt').scrollLeft = 900; });
  const marks = () => engine(page).evaluate(() => window.afGanttLong.marks());
  await expect.poll(async () => (await marks()).some(m => /^← (\d{4}\/)?\d\d\/\d\d$/.test(m))).toBe(true);   // redrawn on the scroll
  expect((await marks()).some(m => /^→ (\d{4}\/)?\d\d\/\d\d$/.test(m))).toBe(true);
  const right = gantt.locator('.v2f-gt-off.r').first(), go = +(await right.getAttribute('data-go'));
  await right.click();
  await expect.poll(() => engine(page).evaluate(() => document.querySelector('#view > .v2f-gantt').scrollLeft)).toBe(Math.max(0, go - 80));
  // a press held as a person holds it: the app's button:active scale used to replace the mark's transform, so the
  // pressed mark jumped off the pointer and the release clicked nothing
  await engine(page).evaluate(() => { document.querySelector('#view > .v2f-gantt').scrollLeft = 900; });
  await expect.poll(async () => (await marks()).some(m => /^→/.test(m))).toBe(true);
  // the marks are redrawn on scroll: wait until the right-hand mark is in place (its box was null once under load, 2026-12-15)
  let rb = null;
  await expect.poll(async () => !!(rb = await gantt.locator('.v2f-gt-off.r').first().boundingBox().catch(() => null))).toBe(true);
  await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2); await page.mouse.down();
  await page.waitForTimeout(150); await page.mouse.up();
  await expect.poll(() => engine(page).evaluate(() => document.querySelector('#view > .v2f-gantt').scrollLeft)).not.toBe(900);
  // F in the chart: the most detailed scale that fits — month for five months at 1440 px
  await gantt.locator('.v2f-gt-head').click();
  await page.keyboard.press('f');
  await expect(gantt.locator('[data-zoom="month"]')).toHaveAttribute('aria-checked', 'true');
  expect(await engine(page).evaluate(() => { const b = document.querySelector('#view > .v2f-gantt'); return b.scrollWidth <= b.clientWidth + 1; })).toBe(true);
  await expect(gantt.locator('.v2f-gt-off')).toHaveCount(0);
  // the ⛶ button next to the scale, and the command palette's 適合畫面 (the hidden V1 #fit), do the same
  await gantt.locator('[data-zoom="day"]').click();
  await gantt.getByRole('button', { name: '適合畫面（F）' }).click();
  await expect(gantt.locator('[data-zoom="month"]')).toHaveAttribute('aria-checked', 'true');
  await gantt.locator('[data-zoom="week"]').click();
  await engine(page).evaluate(() => document.getElementById('fit').click());
  await expect(gantt.locator('[data-zoom="month"]')).toHaveAttribute('aria-checked', 'true');
  expect(errors).toEqual([]);
});

test('CR3: an empty schedule in the Gantt view shows a card; 新增起點 adds the first task', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '空白設計' });
  await engine(page).evaluate(() => { model.nodes.splice(0); model.edges.splice(0); render(); });
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  const card = app.locator('#view > .v2f-gantt .v2f-gt-empty');
  await expect(card).toBeVisible();
  await expect(card.locator('strong')).toHaveText('甘特圖還沒有任務');
  await card.getByRole('button', { name: '＋ 新增起點' }).click();
  await expect.poll(() => engine(page).evaluate(() => model.nodes.length)).toBe(1);
  await expect(card).toHaveCount(0);
  await expect(app.locator('#view > .v2f-gantt .v2f-gt-names .row')).toHaveCount(1);
  expect(errors).toEqual([]);
});
