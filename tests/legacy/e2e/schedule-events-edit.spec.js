// KD8 (使用者 2026-12-10: 事件的編輯通常獨立於時間軸／甘特圖; chose 事件檢視自成一套): in the event view the left list is
// the key dates by category, the inspector is an event overview (no tasks, no 範圍), a selected task is let go; on the
// chart a double-click on a lane adds a date there, a ◆ drags along the days and to another lane, arrows nudge; the list
// is edited in place, Enter goes down and adds a row.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

async function events(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);
  const f = engine(page);
  await expect.poll(() => f.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName)).not.toBe('專案名稱');
  return { app, errors, f, box: app.locator('#view > .v2f-events'), insp: app.locator('#inspector') };
}
const kds = f => f.evaluate(() => (model.keyDates || []).map(k => ({ ...k })));
const iso = (d, n) => new Date((Date.parse(d + 'T00:00:00Z') / 864e5 + n) * 864e5).toISOString().slice(0, 10);

test('KD8: the event view on its own: no task selection, the event overview, the left list by category, no 範圍', async ({ page }) => {
  const { app, errors, f, box, insp } = await events(page);
  await f.evaluate(() => select({ type: 'node', id: model.nodes[2].id }));
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  await expect.poll(() => f.evaluate(() => selection)).toBe(null);          // the task is let go
  await box.getByRole('button', { name: '載入範例事件' }).click();
  const ov = insp.locator('.v2f-ev-ov');
  await expect(ov).toBeVisible();
  await expect(ov.locator('.v2f-ev-count b')).toHaveText('10');
  await expect(insp.locator('.af16-overview')).toBeHidden();               // the task overview is not shown here
  await expect(app.locator('.layout > aside > .inspector-tabs')).toBeHidden();
  // categories: count and show / hide
  await expect(ov.locator('.v2f-ev-cats li')).toHaveCount(4);
  await ov.locator('[data-evcat="ship"]').click();
  await expect(box.locator('.v2f-ev-lane')).toHaveCount(3);
  await ov.locator('[data-evcat="ship"]').click();
  await expect(box.locator('.v2f-ev-lane')).toHaveCount(4);
  // the left list: key dates only, by category
  const nav = app.locator('#nodeList');
  await expect(nav.locator('.schedule-navgroup.v2f-kd-navpart')).toHaveText(['客戶 · 3', '生產 · 2', '出貨 · 3', '正式驗證 · 2']);
  await expect(nav.locator('.v2f-kd-nav')).toHaveCount(10);
  await expect(nav.locator('> :not(.v2f-kd-navpart)').first()).toBeHidden();
  // a key date's panel leaves out 範圍
  await nav.locator('.v2f-kd-nav').first().click();
  const panel = insp.locator('.v2f-kd-panel');
  await expect(panel).toBeVisible();
  await expect(panel.getByLabel('範圍')).toBeHidden();
  // back in the timeline everything is as before
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="timeline"]').click();
  await expect(ov).toHaveCount(0);
  await expect(nav.locator('.schedule-navgroup:not(.v2f-kd-navpart)').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('KD8: on the chart: double-click a lane to add, drag ◆ to another day and lane (Esc cancels), arrows nudge', async ({ page }) => {
  const { app, errors, f, box, insp } = await events(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  await box.getByRole('button', { name: '載入範例事件' }).click();
  // double-click the 生產 lane
  const lane = box.locator('.v2f-ev-lane[data-cat="prod"]'), lb = await lane.boundingBox();
  const x = lb.x + lb.width * 0.6, y = lb.y + lb.height / 2;
  await page.mouse.move(x, y);
  await expect(box.locator('.v2f-ev-ghost')).toHaveCount(1);
  const at = await f.evaluate(([x, y]) => { const fr = window.frameElement?.getBoundingClientRect() || { left: 0, top: 0 }; const a = window.afEventsEdit.at({ clientX: x - fr.left, clientY: y - fr.top }); return { day: new Date(a.day * 864e5).toISOString().slice(0, 10), cat: a.cat.id }; }, [x, y]);
  const n0 = (await kds(f)).length, steps = await f.evaluate(() => past.length);
  await page.mouse.dblclick(x, y);
  await expect.poll(async () => (await kds(f)).length).toBe(n0 + 1);
  expect(await f.evaluate(() => past.length)).toBe(steps + 1);
  const added = (await kds(f)).at(-1);
  expect(added).toMatchObject({ date: at.day, cat: 'prod', title: '新關鍵日期' });
  await expect(insp.locator('.v2f-kd-panel input[name="kdTitle"]')).toBeFocused();
  await insp.locator('.v2f-kd-panel input[name="kdTitle"]').fill('EVT 開始');
  await insp.locator('.v2f-kd-panel input[name="kdTitle"]').press('Enter');
  // drag 客戶 Gate 2 to the right and down into 出貨; then one undo puts it back
  const gate = (await kds(f)).find(k => k.title === '客戶 Gate 2');
  const m = box.locator(`.v2f-ev-kd[data-kd="${gate.id}"] path`), mb = await m.boundingBox(), ship = await box.locator('.v2f-ev-lane[data-cat="ship"]').boundingBox();
  const geo = await f.evaluate(() => window.afEventsEdit.geo()), px = (geo.W - geo.LW - geo.R) / (geo.b - geo.a);
  await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2);
  await page.mouse.down();
  await page.mouse.move(mb.x + mb.width / 2 + 10 * px, ship.y + ship.height / 2, { steps: 6 });
  await expect(app.locator('.v2f-kd-tip')).toContainText('延後 10 天 · 移到「出貨」');
  await page.mouse.up();
  await expect.poll(async () => (await kds(f)).find(k => k.id === gate.id)).toMatchObject({ date: iso(gate.date, 10), cat: 'ship' });
  await f.evaluate(() => undo());
  await expect.poll(async () => (await kds(f)).find(k => k.id === gate.id)).toMatchObject({ date: gate.date, cat: 'customer' });
  // Esc during a drag changes nothing
  const mb2 = await box.locator(`.v2f-ev-kd[data-kd="${gate.id}"] path`).boundingBox();
  await page.mouse.move(mb2.x + mb2.width / 2, mb2.y + mb2.height / 2);
  await page.mouse.down();
  await page.mouse.move(mb2.x + mb2.width / 2 + 40, mb2.y + mb2.height / 2, { steps: 4 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect((await kds(f)).find(k => k.id === gate.id)).toMatchObject({ date: gate.date, cat: 'customer' });
  // arrows: a day, a week, the next category
  await box.locator(`.v2f-ev-kd[data-kd="${gate.id}"] path`).click();
  await expect(insp.locator('.v2f-kd-panel strong')).toHaveText('客戶 Gate 2');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('ArrowDown');
  await expect.poll(async () => (await kds(f)).find(k => k.id === gate.id)).toMatchObject({ date: iso(gate.date, -6), cat: 'prod' });
  expect(errors).toEqual([]);
});

test('KD8: the list is edited in place: fields save, Enter goes down, the last Enter adds a row, rows delete', async ({ page }) => {
  const { app, errors, f, box } = await events(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  await box.getByRole('radio', { name: '清單', exact: true }).click();
  // an empty schedule: the list is ready to type into
  await box.getByRole('button', { name: '＋ 新增一列' }).click();
  const name0 = box.locator('tbody tr').first().locator('[name="evTitle"]');
  await expect(name0).toBeFocused();
  await name0.fill('客戶 Kickoff');
  await name0.press('Enter');                                              // the last row: a new one
  await expect(box.locator('tbody tr')).toHaveCount(2);
  const name1 = box.locator('tbody tr').nth(1).locator('[name="evTitle"]');
  await expect(name1).toBeFocused();
  await name1.fill('樣品寄出');
  await name1.press('Enter');
  await expect(box.locator('tbody tr')).toHaveCount(3);
  let ks = await kds(f);
  expect(ks.map(k => k.title)).toEqual(['客戶 Kickoff', '樣品寄出', '']);
  expect(ks[1].date).toBe(iso(ks[0].date, 1));                            // the day after the last one
  // fields: category, status, date
  const r1 = box.locator(`tr[data-kd="${ks[1].id}"]`);
  await r1.locator('[name="evCat"]').selectOption('ship');
  await expect.poll(async () => (await kds(f))[1].cat).toBe('ship');
  await box.locator(`tr[data-kd="${ks[1].id}"] [name="evStatus"]`).selectOption('moved');
  await expect.poll(async () => (await kds(f))[1]).toMatchObject({ status: 'moved', was: ks[1].date });
  await box.locator(`tr[data-kd="${ks[1].id}"] [name="evDate"]`).fill(iso(ks[1].date, 7));
  await expect.poll(async () => (await kds(f))[1].date).toBe(iso(ks[1].date, 7));
  await expect(box.locator(`tr[data-kd="${ks[1].id}"] td:nth-child(4) small`)).toHaveText('原 ' + ks[1].date.slice(5).replace('-', '/'));
  // delete the empty row
  await box.locator(`tr[data-kd="${ks[2].id}"] .v2f-ev-del`).click();
  await expect(box.locator('tbody tr')).toHaveCount(2);
  expect(errors).toEqual([]);
});
