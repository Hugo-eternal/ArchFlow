// SD1 (時程設計評審 P1, user: 先做屬性面板整理): the task properties of a project schedule — name, then 進度, then 時間,
// then 任務說明, then 前後關係; labels on top; one segment style; sizes on the type scale; another task starts at the top.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

const SCALE = ['11px', '12px', '13px', '14px', '15px', '18px', '24px'];

test('SD1: the task properties in a useful order, labels on top, one segment style, on the type scale; another task scrolls to the top', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page), insp = app.locator('#inspector');
  // nothing selected: the overview is on the scale too (145 天 was 22 px, the legend 11.5, the milestones 12.5)
  await expect(insp.locator('.af16-overview')).toBeVisible();
  const sizes = loc => loc.evaluateAll(els => [...new Set(els.filter(e => e.offsetParent && [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())).map(e => getComputedStyle(e).fontSize).filter(v => v !== '0px'))]);   // 0 px: the shell hides the 任務時間 wrapper text that way
  for (const s of await sizes(insp.locator('*'))) expect(SCALE, s).toContain(s);

  await f.evaluate(() => select({ type: 'node', id: model.nodes[1].id }));
  await expect(insp).toHaveClass(/af2-task-insp/);
  await expect.poll(() => f.evaluate(() => window.afScheduleInspector.order())).toEqual(['is-task', 'is-progress', 'is-time', 'is-notes', 'is-links', 'af2-tfold', 'af2-tdanger']);
  await expect(insp.locator('.is-task > .af2-tsec-title')).toBeHidden();            // the header already says 任務
  await expect(insp.locator('.is-notes textarea')).toBeVisible();
  // 狀態 is on the first screen at 1280 × 720
  const status = insp.getByRole('group', { name: '任務狀態' });
  await expect(status).toBeInViewport();
  // labels on top of their controls
  for (const [label, ctrl] of [['狀態', status], ['類型', insp.getByRole('group', { name: '任務類型' })]]) {
    const l = await insp.locator('.af15-row-label', { hasText: new RegExp('^' + label + '$') }).boundingBox(), c = await ctrl.boundingBox();
    expect(l.y + l.height, label).toBeLessThanOrEqual(c.y + 1);
  }
  const dl = await insp.locator('.af2-dur > .v2f-tlab').boundingBox(), di = await insp.locator('.af2-dur input').boundingBox();
  expect(dl.y + dl.height).toBeLessThanOrEqual(di.y + 1);
  // the time segment chooses like the status segment: white on the light track, not solid ink
  const look = loc => loc.evaluate(b => { const s = getComputedStyle(b); return [s.backgroundColor, s.color]; });
  expect(await look(insp.locator('.af2-tseg button[aria-checked=true]'))).toEqual(await look(status.locator('button[aria-pressed=true]')));
  for (const s of await sizes(insp.locator('*'))) expect(SCALE, s).toContain(s);
  // another task: the panel starts at the top again
  const top = v => f.evaluate(v => {
    let e = document.getElementById('inspector');
    while (e && !(e.scrollHeight > e.clientHeight && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement;
    if (v !== undefined) e.scrollTop = v;
    return e.scrollTop;
  }, v);
  expect(await top(300)).toBeGreaterThan(0);
  await f.evaluate(() => select({ type: 'node', id: model.nodes[4].id }));
  await expect.poll(() => top()).toBe(0);
  await expect(insp.getByLabel('任務名稱')).toBeInViewport();
  expect(errors).toEqual([]);
});

// SD4 (時程設計評審 P2): one way in for each action. 接續任務／新增分支 are on the toolbar and the selection bar, no longer
// in the panel; 「新增起點」 in the overview starts another work stream, so it says so and sits in the overview card.
test('SD4: no second 接續任務／新增分支 in the panel; 新增獨立工作流 in the overview card adds a separate stream', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page), insp = app.locator('#inspector');
  const add = insp.locator('.af16-overview').getByRole('button', { name: '＋ 新增獨立工作流' });
  await expect(add).toBeVisible();
  await expect(insp.getByRole('button', { name: '新增起點' })).toHaveCount(0);
  const before = await f.evaluate(() => ({ n: model.nodes.length, lanes: new Set(model.nodes.map(n => n.graphLane || 0)).size }));
  await add.click();
  await expect.poll(() => f.evaluate(() => model.nodes.length)).toBe(before.n + 1);
  expect(await f.evaluate(() => new Set(model.nodes.map(n => n.graphLane || 0)).size)).toBe(before.lanes + 1);
  // a task: the toolbar has 接續任務, the panel does not repeat it
  await f.evaluate(() => select({ type: 'node', id: model.nodes[1].id }));
  await expect(insp).toHaveClass(/af2-task-insp/);
  await expect(app.locator('.af2-cmdbar [data-cmd="add"]')).toHaveText('接續任務');
  await expect(insp.getByRole('button', { name: '接續任務' })).toHaveCount(0);
  await expect(insp.getByRole('button', { name: '新增分支' })).toHaveCount(0);
  await expect(insp.locator('.is-links .af2-tacts')).toBeHidden();               // the empty action row takes no room
  await expect(insp.getByLabel('前置任務').locator('option').first()).toHaveText('無（獨立工作流的起點）');
  expect(errors).toEqual([]);
});
