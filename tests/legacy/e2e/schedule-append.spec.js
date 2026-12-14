// UX16 (critique 2026-12-08 SC2): 接續任務 after 規劃 put the new task on 規劃's next week, where 設計 already started, so
// 設計 turned red (日期衝突) at once. Now the following tasks move later by the new task's length (durations kept), the
// toast says so, one undo restores everything, and the new task is in view.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, pinScheduleTemplate } from './helpers.js';

test('continue task: inserts after the selected task and moves the following tasks, no date conflict', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));   // SQ25: a new task starts no earlier than today; today is in the week the dates below were written for
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  await pinScheduleTemplate(page);   // the dates below were written for the week of 2026-11-30
  const tasks = () => engine(page).evaluate(() => model.nodes.map(n => ({ id: n.id, title: n.title, s: n.startDate, e: n.endDate })));
  const before = await tasks();
  expect(before.map(t => t.title)).toEqual(['規劃', '設計', '開發', '測試', '發行']);
  await app.locator(`#world .axis-task[id="${before[0].id}"]`).click({ position: { x: 24, y: 14 } });
  await expect.poll(() => engine(page).evaluate(() => selection?.id)).toBe(before[0].id);
  await app.locator('.af2-tool[data-cmd="add"]').click();                  // the toolbar's 接續任務
  await expect.poll(() => engine(page).evaluate(() => model.nodes.length)).toBe(6);
  const after = await tasks(), added = after.find(t => !before.some(b => b.id === t.id));
  expect([added.s, added.e]).toEqual(['2026-12-07', '2026-12-11']);       // right after 規劃, as long as 規劃
  const by = id => after.find(t => t.id === id);
  // 設計 … 發行 moved one week (7 days, durations kept); 規劃 unchanged
  expect(by(before[0].id)).toEqual(before[0]);
  expect(before.slice(1).map(t => [by(t.id).s, by(t.id).e])).toEqual([['2026-12-14', '2026-12-25'], ['2026-12-28', '2027-01-15'], ['2027-01-18', '2027-01-29'], ['2027-02-01', '2027-02-04']]);
  await expect(app.locator('.af2-status-notice')).toContainText('後面 4 個任務順延 7 天（工期不變）；可按復原還原');
  // no conflict: no card is marked, and the new task is on screen
  expect(await engine(page).evaluate(() => document.body.innerText.includes('日期衝突'))).toBe(false);
  const inView = await engine(page).evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(), v = document.getElementById('view').getBoundingClientRect(); return r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom; }, added.id);
  expect(inView).toBe(true);
  // one undo restores the dates and removes the task
  await engine(page).evaluate(() => document.activeElement?.blur());
  await app.getByRole('button', { name: '復原' }).click();
  await expect.poll(tasks).toEqual(before);
  expect(errors).toEqual([]);
});
