// KD3 (使用者 2026-12-10: 任務越過 Gate 只提醒): a task still running on an upcoming key date is listed in 需注意 and
// the key date's name is framed in red; the key-date panel lists those tasks; the overview has a 關鍵日期 section with
// per-category show / hide; the task list has a 關鍵日期 group.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('KD3: a gate crossed by a task warns (no blocking); overview section and category switches (Gantt view); none in the timeline view', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page), insp = app.locator('#inspector');
  await expect(insp.locator('.af16-overview')).toBeVisible();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);
  // a gate five days into 電路設計 (the template dates move with today, so read them)
  const t = await f.evaluate(() => { const n = model.nodes.find(n => n.title === '電路設計'); n.afStatus = 'doing'; render(); commit();   // SQ8/SQ25: a task that is done is not warned, and the template's statuses follow today
    const iso = d => new Date(d * 864e5).toISOString().slice(0, 10), s = Date.parse(n.startDate + 'T00:00:00Z') / 864e5, e = Date.parse(n.endDate + 'T00:00:00Z') / 864e5; return { id: n.id, gate: iso(s + 5), late: e - s - 5 }; });
  const gate = await f.evaluate(d => window.afKeyDates.add({ title: '客戶 Gate 2', date: d, cat: 'customer' }), t.gate);
  await f.evaluate(() => window.afKeyDates.add({ title: '樣品寄出', date: '2027-12-01', cat: 'ship' }));
  // the task: one 需注意 entry; nothing moved
  const before = await f.evaluate(id => model.nodes.find(n => n.id === id).endDate, t.id);
  await f.evaluate(id => select({ type: 'node', id }), t.id);
  await expect(insp.locator('.af16-issue-gate')).toHaveText('◆ 跨過關鍵日期「客戶 Gate 2」（' + t.gate.slice(5).replace('-', '/') + '），結束日晚 ' + t.late + ' 天');
  expect(await f.evaluate(id => model.nodes.find(n => n.id === id).endDate, t.id)).toBe(before);
  // the gate's name framed in red in the Gantt chart (KD9: the timeline shows no key dates)
  await f.evaluate(() => window.afScheduleView('gantt'));
  await expect(app.locator(`#view > .v2f-gantt .v2f-gt-kdlab[data-kd="${gate}"] rect[stroke="#B8321F"]`)).toHaveCount(1);
  // the key-date panel lists the task; pressing it selects the task
  await f.evaluate(id => window.afKeyDateEdit.select(id), gate);
  const hits = insp.locator('.v2f-kd-hits button');
  // SQ8 (user 2026-12-13): a task that is done is not warned
  const crossing = await f.evaluate(d => model.nodes.filter(n => n.timeType === 'range' && n.afStatus !== 'done' && n.startDate < d && n.endDate > d).map(n => n.title), t.gate);
  expect(crossing).toContain('電路設計');
  await expect(hits).toHaveCount(crossing.length);                         // 韌體架構 on the branch runs across it too
  const hit = hits.filter({ hasText: '電路設計' });
  await hit.click();
  await expect.poll(() => f.evaluate(() => selection?.id)).toBe(t.id);
  // another work stream, or done: no warning
  const fw = await f.evaluate(() => model.nodes.find(n => n.title === '韌體架構').id);
  await f.evaluate(([g, fw]) => window.afKeyDates.update(g, { scope: fw }), [gate, fw]);
  await expect(insp.locator('.af16-issue-gate')).toHaveCount(0);
  await f.evaluate(g => window.afKeyDates.update(g, { scope: 'all', status: 'done' }), gate);
  await expect(insp.locator('.af16-issue-gate')).toHaveCount(0);
  await f.evaluate(g => window.afKeyDates.update(g, { status: 'todo' }), gate);
  await expect(insp.locator('.af16-issue-gate')).toHaveCount(1);
  // overview: the section, the countdown, and a category switch that hides its markers on screen
  await f.evaluate(() => select(null));
  const sec = insp.locator('.af16-overview .v2f-kd-ov');
  await expect(sec.locator('.af15-sub')).toHaveText('關鍵日期 · 2');
  await expect(sec.locator('[data-kd]').first()).toContainText('客戶 Gate 2');
  await expect(sec.locator('[data-kd]').first()).toContainText(crossing.length + ' 個任務越過');
  const marks = app.locator('#view > .v2f-gantt :is(.v2f-gt-kd, .v2f-gt-kdout)');
  await expect(marks).toHaveCount(2);
  await sec.getByRole('button', { name: '出貨' }).click();
  await expect(marks).toHaveCount(1);
  await expect(sec.getByRole('button', { name: '出貨' })).toHaveAttribute('aria-pressed', 'false');
  expect(await f.evaluate(() => model.keyDates.length)).toBe(2);              // hidden, not removed
  await sec.getByRole('button', { name: '出貨' }).click();
  await expect(marks).toHaveCount(2);
  // the task list: KD9, the timeline view lists no key dates (the event view lists them by category, KD8)
  await f.evaluate(() => window.afScheduleView('timeline'));
  await expect(app.locator('#nodeList .v2f-kd-navpart')).toHaveCount(0);
  await expect(insp.locator('.af16-overview .v2f-kd-ov')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('VS17: switching language with a schedule open draws the key-date list without errors (Gantt and event views)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await expect(app.locator('#inspector .af16-overview')).toBeVisible();
  await engine(page).evaluate(() => { window.afKeyDates.add({ title: '樣品寄出', date: '2027-12-01', cat: 'ship' }); window.afScheduleView('gantt'); });
  await expect(app.locator('#nodeList .v2f-kd-nav')).toHaveCount(1);
  // the app restarts with the project open: the patches draw the list as they start
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Save', exact: true })).toBeVisible({ timeout: 20000 });
  await expect(app.locator('#nodeList .v2f-kd-nav')).toHaveText(/樣品寄出/);
  await expect(app.locator('#nodeList .schedule-navgroup.v2f-kd-navpart')).toHaveText('Key dates');
  await engine(page).evaluate(() => window.afScheduleView('events'));
  await expect(app.locator('#nodeList .v2f-kd-nav')).toHaveCount(1);
  await app.getByRole('radio', { name: '中' }).first().click();
  await expect(app.getByRole('button', { name: '儲存', exact: true })).toBeVisible({ timeout: 20000 });
  await expect(app.locator('#nodeList .v2f-kd-nav')).toHaveText(/樣品寄出/);
  expect(errors).toEqual([]);
});
