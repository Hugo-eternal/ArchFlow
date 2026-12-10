// KD8 / KD11 (使用者 2026-12-10: 事件的編輯通常獨立於時間軸／甘特圖; 左側是各案子): in the event view the left list is
// the key dates grouped like the rows, the inspector is an event overview (no tasks, no 範圍), a selected task is let
// go; on the chart a double-click on a row adds a date there, a ◆ drags along the days and to another row, arrows
// nudge; the list is edited in place, Enter goes down and adds a row.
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

test('KD8: the event view on its own: no task selection, the event overview, the left list like the rows, no 範圍', async ({ page }) => {
  const { app, errors, f, box, insp } = await events(page);
  await f.evaluate(() => select({ type: 'node', id: model.nodes[2].id }));
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  await expect.poll(() => f.evaluate(() => selection)).toBe(null);          // the task is let go
  await box.getByRole('button', { name: '載入車用範例' }).click();
  const ov = insp.locator('.v2f-ev-ov');
  await expect(ov).toBeVisible();
  const n = await f.evaluate(() => model.keyDates.length);
  expect(n).toBe(23);
  await expect(ov.locator('.v2f-ev-count b')).toHaveText(String(n));
  await expect(insp.locator('.af16-overview')).toBeHidden();               // the task overview is not shown here
  await expect(app.locator('.layout > aside > .inspector-tabs')).toBeHidden();
  // the left list: key dates only, grouped like the rows (the sample's four automotive projects)
  const nav = app.locator('#nodeList');
  await expect(nav.locator('.schedule-navgroup.v2f-kd-navpart')).toHaveText(['12.3" 數位儀表 · 7', '15.6" 中控大屏 · 6', 'W-HUD 抬頭顯示 · 5', '電子後視鏡 CMS · 5']);
  // rows by category; categories: count and show / hide
  await box.getByRole('radio', { name: '依類別' }).click();
  await expect(ov.locator('.v2f-ev-cats').first().locator('li')).toHaveCount(4);
  await ov.locator('[data-evcat="ship"]').click();
  await expect(box.locator('.v2f-ev-row')).toHaveCount(3);
  await ov.locator('[data-evcat="ship"]').click();
  await expect(box.locator('.v2f-ev-row')).toHaveCount(4);
  const byCat = await f.evaluate(() => ['customer', 'prod', 'ship', 'verify'].map(c => model.keyDates.filter(k => k.cat === c).length));
  await expect(nav.locator('.schedule-navgroup.v2f-kd-navpart')).toHaveText(['客戶 · ' + byCat[0], '生產 · ' + byCat[1], '出貨 · ' + byCat[2], '正式驗證 · ' + byCat[3]]);
  await expect(nav.locator('.v2f-kd-nav')).toHaveCount(n);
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

// two projects with a few dates in this month and the next
async function seed(f) {
  return f.evaluate(([a, b, c]) => {
    const A = window.afKeyDates, p1 = A.addProj({ name: '12.3" 數位儀表' }), p2 = A.addProj({ name: 'W-HUD' });
    return { p1, p2, gate: A.add({ title: '客戶 Gate 2', date: a, cat: 'customer', proj: p1 }), b: A.add({ title: 'B 樣送樣', date: b, cat: 'ship', proj: p1 }), c: A.add({ title: 'Design review', date: c, cat: 'customer', proj: p2 }) };
  }, [iso(new Date().toISOString().slice(0, 10), 20), iso(new Date().toISOString().slice(0, 10), 30), iso(new Date().toISOString().slice(0, 10), 25)]);
}

test('KD11: on the chart: double-click a row to add in that project, drag ◆ to another day and project (Esc cancels), arrows nudge; 月份格 double-click adds in that month', async ({ page }) => {
  const { app, errors, f, box, insp } = await events(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  const s = await seed(f);
  // double-click the W-HUD row
  const row = box.locator(`.v2f-ev-row[data-row="${s.p2}"]`), rb = await row.boundingBox();
  const x = rb.x + rb.width * 0.7, y = rb.y + rb.height / 2;
  await page.mouse.move(x, y);
  await expect(box.locator('.v2f-ev-ghost')).toHaveCount(1);
  const at = await f.evaluate(([x, y]) => { const fr = window.frameElement?.getBoundingClientRect() || { left: 0, top: 0 }; const a = window.afEventsEdit.at({ clientX: x - fr.left, clientY: y - fr.top }); return { day: new Date(a.day * 864e5).toISOString().slice(0, 10), row: a.row }; }, [x, y]);
  expect(at.row).toBe(s.p2);
  const n0 = (await kds(f)).length, steps = await f.evaluate(() => past.length);
  await page.mouse.dblclick(x, y);
  await expect.poll(async () => (await kds(f)).length).toBe(n0 + 1);
  expect(await f.evaluate(() => past.length)).toBe(steps + 1);
  expect((await kds(f)).at(-1)).toMatchObject({ date: at.day, proj: s.p2, title: '新關鍵日期' });
  await expect(insp.locator('.v2f-kd-panel input[name="kdTitle"]')).toBeFocused();
  await insp.locator('.v2f-kd-panel input[name="kdTitle"]').fill('EVT 開始');
  await insp.locator('.v2f-kd-panel input[name="kdTitle"]').press('Enter');
  // drag 客戶 Gate 2 ten days later and down into W-HUD; one undo puts it back
  const gate = (await kds(f)).find(k => k.id === s.gate);
  const pin = () => box.locator(`svg .v2f-ev-kd[data-kd="${s.gate}"] > path`).first();
  const mb = await pin().boundingBox(), target = await box.locator(`.v2f-ev-row[data-row="${s.p2}"]`).boundingBox();
  const geo = await f.evaluate(() => window.afEventsEdit.geo()), px = (geo.W - geo.LW - geo.R) / (geo.b - geo.a);
  await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2);
  await page.mouse.down();
  await page.mouse.move(mb.x + mb.width / 2 + 10 * px, target.y + target.height / 2, { steps: 6 });
  await expect(app.locator('.v2f-kd-tip')).toContainText('延後 10 天 · 移到「W-HUD」');
  await page.mouse.up();
  await expect.poll(async () => (await kds(f)).find(k => k.id === s.gate)).toMatchObject({ date: iso(gate.date, 10), proj: s.p2 });
  await f.evaluate(() => undo());
  await expect.poll(async () => (await kds(f)).find(k => k.id === s.gate)).toMatchObject({ date: gate.date, proj: s.p1 });
  // Esc during a drag changes nothing
  const mb2 = await pin().boundingBox();
  await page.mouse.move(mb2.x + mb2.width / 2, mb2.y + mb2.height / 2);
  await page.mouse.down();
  await page.mouse.move(mb2.x + mb2.width / 2 + 40, mb2.y + mb2.height / 2, { steps: 4 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect((await kds(f)).find(k => k.id === s.gate)).toMatchObject({ date: gate.date, proj: s.p1 });
  // arrows: a day, a week back, the next row (W-HUD)
  await pin().click();
  await expect(insp.locator('.v2f-kd-panel strong')).toHaveText('客戶 Gate 2');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('ArrowDown');
  await expect.poll(async () => (await kds(f)).find(k => k.id === s.gate)).toMatchObject({ date: iso(gate.date, -6), proj: s.p2 });
  // 月份格: a double-click in an empty cell adds a date in that month, in that row
  await box.getByRole('radio', { name: '月份格', exact: true }).click();
  const cells = box.locator(`.v2f-ev-cell[data-row="${s.p1}"]`), last = cells.last(), month = await last.getAttribute('data-month');
  await last.dblclick({ position: { x: 20, y: 30 } });
  await expect.poll(async () => (await kds(f)).filter(k => k.proj === s.p1 && k.date === month + '-01').length).toBe(1);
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
  await expect(box.locator(`tr[data-kd="${ks[1].id}"] td:nth-child(5) small`)).toHaveText('原 ' + ks[1].date.slice(5).replace('-', '/'));
  // delete the empty row
  await box.locator(`tr[data-kd="${ks[2].id}"] .v2f-ev-del`).click();
  await expect(box.locator('tbody tr')).toHaveCount(2);
  expect(errors).toEqual([]);
});
