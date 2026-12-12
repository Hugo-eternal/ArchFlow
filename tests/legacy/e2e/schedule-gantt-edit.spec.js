// GT3 (user 2026-12-09: 拖曳不要自動推後後續任務): the Gantt chart edits dates by dragging bars, their ends and ◆,
// by pressing on a row without dates, and with the arrow keys; each edit is one undo step; later tasks never move.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle, pinScheduleTemplate } from './helpers.js';

const dates = page => engine(page).evaluate(() => model.nodes.map(n => [n.title, n.timeType === 'deadline' ? n.deadline : n.startDate + '..' + n.endDate]));

async function openGantt(page, start = '範本') {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start });
  if (start === '範本') await pinScheduleTemplate(page);   // its dates below were written for the week of 2026-11-30
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  const gantt = app.locator('#view > .v2f-gantt');
  await gantt.locator('[data-zoom="day"]').click();                 // 22 px a day
  await settle(page);                                               // the chart is redrawn at the new zoom: a bar found before that is gone
  return { app, errors, gantt, bar: i => gantt.locator('.v2f-gt-body g.v2f-gt-task').nth(i).locator('rect').first() };
}
async function drag(page, loc, days, where = 'middle') {
  await loc.scrollIntoViewIfNeeded();                              // the chart scrolls; a bar may start off screen
  const b = await loc.boundingBox(), y = b.y + b.height / 2;
  const x = where === 'start' ? b.x + 3 : where === 'end' ? b.x + b.width - 3 : b.x + b.width / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  await page.mouse.move(x + days * 11, y, { steps: 4 });
  await page.mouse.move(x + days * 22, y, { steps: 4 });
  return () => page.mouse.up();
}

test('drag a bar: both dates move, later tasks stay, the overlap is red, one undo puts it back', async ({ page }) => {
  const { app, errors, gantt, bar } = await openGantt(page);
  const before = await dates(page);
  expect(before.slice(0, 3)).toEqual([['規劃', '2026-11-30..2026-12-04'], ['設計', '2026-12-07..2026-12-18'], ['開發', '2026-12-21..2027-01-08']]);
  const up = await drag(page, bar(1), 3);
  await expect(gantt.locator('.v2f-gt-tip')).toHaveText('12/10 → 12/21 · 12 天');   // the tooltip follows the drag
  expect((await dates(page))[1]).toEqual(['設計', '2026-12-10..2026-12-21']);
  await up();
  await expect(gantt.locator('.v2f-gt-tip')).toHaveCount(0);
  const after = await dates(page);
  expect(after[1]).toEqual(['設計', '2026-12-10..2026-12-21']);
  expect(after.filter((_, i) => i !== 1)).toEqual(before.filter((_, i) => i !== 1));    // 開發 is not pushed back
  await expect(gantt.locator('path[stroke="#B8321F"]')).toHaveCount(1);
  await expect(app.locator('.af2-status-notice')).toContainText('不會自動順延');
  await expect.poll(() => engine(page).evaluate(() => selection?.id)).toBe(await engine(page).evaluate(() => model.nodes[1].id));
  await app.getByRole('button', { name: '復原' }).click();
  expect(await dates(page)).toEqual(before);
  await expect(gantt.locator('path[stroke="#B8321F"]')).toHaveCount(0);
  expect(await engine(page).evaluate(() => window.afScheduleView())).toBe('gantt');
  expect(errors).toEqual([]);
});

test('drag the ends of a bar and a ◆; Esc cancels; a press without moving changes nothing', async ({ page }) => {
  const { app, errors, gantt, bar } = await openGantt(page);
  const past = () => engine(page).evaluate(() => past.length);
  // the end of 規劃 two days later; the start stays
  await (await drag(page, bar(0), 2, 'end'))();
  expect((await dates(page))[0]).toEqual(['規劃', '2026-11-30..2026-12-06']);
  // the start of 設計 can not pass its end
  await (await drag(page, bar(1), 20, 'start'))();
  expect((await dates(page))[1]).toEqual(['設計', '2026-12-18..2026-12-18']);
  // Esc during a drag puts the dates back and adds no undo step
  const n = await past(), was = await dates(page);
  const up = await drag(page, bar(2), 4);
  await page.keyboard.press('Escape');
  await up();
  expect(await dates(page)).toEqual(was);
  expect(await past()).toBe(n);
  await expect(app.locator('.af2-status-notice')).toContainText('已取消拖曳');
  // a press that does not move
  await (await drag(page, bar(2), 0))();
  expect(await past()).toBe(n);
  // a deadline task: its ◆ moves the deadline
  await engine(page).evaluate(() => { const t = model.nodes[4]; t.timeType = 'deadline'; t.deadline = '2027-01-28'; render(); commit(); });
  await (await drag(page, gantt.locator('.v2f-gt-body g.v2f-gt-task').nth(4).locator('path'), -2))();
  expect((await dates(page))[4]).toEqual(['發行', '2027-01-26']);
  expect(errors).toEqual([]);
});

test('arrow keys: ← → move a day, Shift changes the end, ↑ ↓ pick the row; the hidden timeline card does not move', async ({ page }) => {
  const { app, errors, gantt, bar } = await openGantt(page);
  await bar(2).click();
  const card = () => engine(page).evaluate(() => [model.nodes[2].x, model.nodes[2].y, model.nodes[2].cardDx, model.nodes[2].axisDx]);
  const was = await card(), n = await engine(page).evaluate(() => past.length);
  await page.keyboard.press('ArrowRight');
  expect((await dates(page))[2]).toEqual(['開發', '2026-12-22..2027-01-09']);
  await page.keyboard.press('Shift+ArrowRight');
  expect((await dates(page))[2]).toEqual(['開發', '2026-12-22..2027-01-10']);
  await page.keyboard.press('ArrowLeft');
  expect((await dates(page))[2]).toEqual(['開發', '2026-12-21..2027-01-09']);
  expect(await engine(page).evaluate(() => past.length)).toBe(n + 3);     // one undo step per key
  expect(await card()).toEqual(was);
  await page.keyboard.press('ArrowDown');
  await expect(gantt.locator('.v2f-gt-names .row.sel')).toHaveText('測試');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(gantt.locator('.v2f-gt-names .row.sel')).toHaveText('設計');
  // typing in the inspector is not affected
  await app.locator('#inspector input').first().focus();
  await page.keyboard.press('ArrowRight');
  expect((await dates(page))[1]).toEqual(['設計', '2026-12-07..2026-12-18']);
  expect(errors).toEqual([]);
});

test('a task without dates gets five days from the day pressed on its row', async ({ page }) => {
  const { app, errors, gantt } = await openGantt(page, '空白');
  await app.locator('.af2-cmdbar [data-cmd="add"]').click();
  await engine(page).evaluate(() => { const n = model.nodes[0]; n.timeType = 'none'; n.startDate = n.endDate = n.deadline = ''; render(); commit(); });
  const row = gantt.locator('.v2f-gt-body g.v2f-gt-task').first().locator('rect').first();
  const b = await row.boundingBox();
  await page.mouse.click(b.x + 300, b.y + b.height / 2);
  const t = await engine(page).evaluate(() => { const n = model.nodes[0]; return { type: n.timeType, days: (Date.parse(n.endDate) - Date.parse(n.startDate)) / 864e5 + 1 }; });
  expect(t).toEqual({ type: 'range', days: 5 });
  await expect(gantt.locator('text.unset')).toHaveCount(0);
  await app.getByRole('button', { name: '復原' }).click();
  await expect(gantt.locator('text.unset')).toHaveCount(1);
  expect(errors).toEqual([]);
});
