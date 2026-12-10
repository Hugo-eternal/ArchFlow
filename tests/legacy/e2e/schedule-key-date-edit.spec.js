// KD2: key dates are added and edited on screen — 新增關鍵日期 on the toolbar, K, a double-click on the Gantt date
// header; pressing a marker opens its own properties; dragging ◆ moves the date (Esc puts it back, one undo step).
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

async function plan(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page);
  await expect(app.locator('#inspector .af16-overview')).toBeVisible();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);   // the overview is drawn behind the start screen first
  await expect.poll(() => f.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName)).not.toBe('專案名稱');
  return { app, errors, f, insp: app.locator('#inspector') };
}
const kds = f => f.evaluate(() => (model.keyDates || []).map(k => ({ ...k })));

test('KD2: add from the toolbar and with K; edit name, date, category, status and scope in the panel; delete and undo', async ({ page }) => {
  const { app, errors, f, insp } = await plan(page);
  // toolbar: after 新增文字; the new date is the selected task's end date
  const add = app.locator('.af2-cmdbar .v2f-kd-add');
  await expect(add).toHaveText('新增關鍵日期');
  const end = await f.evaluate(() => { const n = model.nodes.find(n => n.title === '電路設計'); select({ type: 'node', id: n.id }); return n.endDate; });
  await add.click();
  const panel = insp.locator('.v2f-kd-panel');
  await expect(panel).toBeVisible();
  await expect(insp.locator('.af16-overview')).toBeHidden();                 // the panel replaces the overview
  expect(await f.evaluate(() => selection)).toBe(null);
  const name = panel.getByRole('textbox', { name: '名稱' });
  await expect(name).toBeFocused();
  await name.fill('客戶 Gate 3');
  await name.press('Enter');
  await expect.poll(async () => (await kds(f))[0]).toMatchObject({ title: '客戶 Gate 3', date: end, cat: 'customer', status: 'todo', scope: 'all' });
  // date ±1, category, status, scope
  await panel.getByRole('button', { name: '延後一天' }).click();
  await panel.getByRole('radio', { name: '正式驗證' }).click();
  await panel.getByRole('radiogroup', { name: '狀態' }).getByRole('radio', { name: '已完成' }).click();
  const lane = await f.evaluate(() => model.nodes.find(n => n.title === '韌體架構').id);
  await panel.getByLabel('範圍').selectOption(lane);
  await expect.poll(async () => (await kds(f))[0]).toMatchObject({ date: await f.evaluate(e => new Date((Date.parse(e + 'T00:00:00Z') / 864e5 + 1) * 864e5).toISOString().slice(0, 10), end), cat: 'verify', status: 'done', scope: lane });
  // K adds another (today when nothing is selected); Esc deselects; pressing a marker selects it
  await panel.getByRole('button', { name: '取消選取' }).click();
  await expect(panel).toHaveCount(0);
  await app.locator('#view').click({ position: { x: 40, y: 40 } });
  await page.keyboard.press('k');
  await expect.poll(async () => (await kds(f)).length).toBe(2);
  await expect(insp.locator('.v2f-kd-panel')).toBeVisible();
  await page.keyboard.press('Escape');                                      // the name field has the focus: Esc leaves it…
  await app.locator('#view').click({ position: { x: 40, y: 40 } });
  await expect(insp.locator('.v2f-kd-panel')).toHaveCount(0);
  const first = (await kds(f))[0].id;
  await app.locator(`#edges .v2f-kd-item[data-kd="${first}"] path`).click();
  await expect(insp.locator('.v2f-kd-panel strong')).toHaveText('客戶 Gate 3');
  await expect(app.locator(`#edges .v2f-kd-item[data-kd="${first}"]`)).toHaveClass(/sel/);
  // Del deletes, undo brings it back
  await page.keyboard.press('Delete');
  await expect.poll(async () => (await kds(f)).map(k => k.id)).not.toContain(first);
  await f.evaluate(() => undo());
  await expect.poll(async () => (await kds(f)).map(k => k.id)).toContain(first);
  // selecting a task closes the key-date panel
  await f.evaluate(id => window.afKeyDateEdit.select(id), first);
  await expect(insp.locator('.v2f-kd-panel')).toBeVisible();
  await f.evaluate(() => select({ type: 'node', id: model.nodes[0].id }));
  await expect(insp.locator('.v2f-kd-panel')).toHaveCount(0);
  await expect(insp).toHaveClass(/af2-task-insp/);
  expect(errors).toEqual([]);
});

test('KD2: drag ◆ on the timeline and in the Gantt chart; Esc puts it back; a double-click on the Gantt dates adds one', async ({ page }) => {
  const { app, errors, f } = await plan(page);
  const id = await f.evaluate(() => window.afKeyDates.add({ title: '送件', date: '2026-11-20', cat: 'verify' }));
  const date = () => f.evaluate(id => model.keyDates.find(k => k.id === id).date, id);
  const undoDepth = () => f.evaluate(() => past.length);
  // timeline: drag right moves it later, one undo step
  const d = app.locator(`#edges .v2f-kd-item[data-kd="${id}"] path`);
  await expect(d).toBeVisible();
  const b = await d.boundingBox(), before = await undoDepth();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + 80, b.y + b.height / 2, { steps: 6 });
  await expect(app.locator('.v2f-kd-tip')).toContainText('11/20 →');
  await page.mouse.up();
  const moved = await date();
  expect(moved > '2026-11-20').toBe(true);
  expect(await undoDepth()).toBe(before + 1);
  // Esc during a drag puts it back
  const b2 = await app.locator(`#edges .v2f-kd-item[data-kd="${id}"] path`).boundingBox();
  await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2);
  await page.mouse.down();
  await page.mouse.move(b2.x + 120, b2.y + b2.height / 2, { steps: 6 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await date()).toBe(moved);
  // Gantt: drag left moves it earlier
  await f.evaluate(() => window.afScheduleView('gantt'));
  const g = app.locator(`#view > .v2f-gantt .v2f-gt-kd[data-kd="${id}"] path`);
  await expect(g).toBeVisible();
  const gb = await g.boundingBox();
  await page.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2);
  await page.mouse.down();
  await page.mouse.move(gb.x - 60, gb.y + gb.height / 2, { steps: 6 });
  await page.mouse.up();
  expect((await date()) < moved).toBe(true);
  // double-click on the date header adds a key date at that day
  const head = app.locator('#view > .v2f-gantt .v2f-gt-head svg');
  const hb = await head.boundingBox();
  await page.mouse.dblclick(hb.x + 300, hb.y + 30);
  await expect.poll(() => f.evaluate(() => model.keyDates.length)).toBe(2);
  expect(await f.evaluate(() => { const k = model.keyDates[1], E = window.afKeyDateEdit; return Math.abs(E.ganttX(k.date) - 300) < E.ganttDw() + 2; })).toBe(true);
  expect(errors).toEqual([]);
});
