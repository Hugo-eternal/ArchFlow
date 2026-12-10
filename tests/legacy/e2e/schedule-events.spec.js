// KD4 / KD11 (使用者 2026-12-10: 左側是各案子，上方是時間軸; demo docs/demo/schedule-events-portfolio.html): the event view
// is a board of separate dates — a row per project (or category), the months across, a window of 3 / 6 / 12 months with
// the dates outside named at the row's ends; 時間刻度, 月份格 and 清單; CSV and a picture of the window.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine } from './helpers.js';

async function plan(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const f = engine(page);
  await expect(app.locator('#inspector .af16-overview')).toBeVisible();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);
  await expect.poll(() => f.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName)).not.toBe('專案名稱');
  return { app, errors, f };
}
const iso = n => new Date((Math.floor(Date.now() / 864e5) + n) * 864e5).toISOString().slice(0, 10);
// two projects, a few dates around today, one far in the future
async function seed(f) {
  return f.evaluate(([d0, d1, d2, d3, far]) => {
    const A = window.afKeyDates, p1 = A.addProj({ name: '12.3" 數位儀表', sub: '客戶 A' }), p2 = A.addProj({ name: 'W-HUD', sub: '客戶 C' });
    const ids = [A.add({ title: 'DV 測試開始', date: d0, cat: 'verify', proj: p1 }), A.add({ title: 'B 樣送樣', date: d1, cat: 'ship', proj: p1 }), A.add({ title: 'Design review', date: d2, cat: 'customer', proj: p2 }),
      A.add({ title: 'SOP', date: d3, cat: 'prod', proj: p1 }), A.add({ title: '量產出貨', date: far, cat: 'ship', proj: p2 }), A.add({ title: '未分案日期', date: d1, cat: 'customer' })];
    return { p1, p2, ids };
  }, [iso(5), iso(7), iso(12), iso(60), iso(400)]);
}

test('KD11: rows per project (未分案 last) or per category; the window moves; a date outside is named at the row end and jumps there', async ({ page }) => {
  const { app, errors, f } = await plan(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  const box = app.locator('#view > .v2f-events');
  await expect(box.locator('.v2f-ev-empty strong')).toHaveText('還沒有事件');
  const { ids } = await seed(f);
  const svg = box.locator('svg.v2f-ev-svg');
  // rows: the projects in their order, then 未分案
  expect(await svg.locator('.v2f-ev-row').evaluateAll(l => l.length)).toBe(3);
  for (const n of ['12.3" 數位儀表', 'W-HUD', '未分案']) await expect(svg.locator('text', { hasText: new RegExp('^' + n.replace(/[.]/g, '\\.') + '$') })).toHaveCount(1);
  // each date in bold with at most five characters of its name
  await expect(svg.locator(`.v2f-ev-kd[data-kd="${ids[0]}"] text`)).toHaveText(new RegExp('^' + iso(5).slice(5).replace('-', '/') + ' DV 測試開…$'));
  await expect(svg.locator(`.v2f-ev-kd[data-kd="${ids[0]}"] text tspan`).first()).toHaveAttribute('font-weight', '700');
  // the window: six months from last month; the far date is named at the end of its row, not drawn
  await expect(svg.locator(`.v2f-ev-kd[data-kd="${ids[4]}"]`)).toHaveCount(0);
  const jump = svg.locator(`.v2f-ev-jump[data-kd="${ids[4]}"]`);
  await expect(jump).toContainText('→ ' + iso(400).slice(5).replace('-', '/') + ' 量產出貨');
  await jump.click();
  await expect(svg.locator(`.v2f-ev-kd[data-kd="${ids[4]}"]`).first()).toBeVisible();
  await expect(app.locator('#inspector .v2f-kd-panel strong')).toHaveText('量產出貨');
  await box.getByRole('button', { name: '今天' }).click();
  await expect(svg.locator(`.v2f-ev-kd[data-kd="${ids[4]}"]`)).toHaveCount(0);
  // ‹ › and the span
  const label = box.locator('.v2f-ev-nav b'), l0 = await label.textContent();
  await box.getByRole('button', { name: '往後一個月' }).click();
  await expect(label).not.toHaveText(l0);
  await box.getByRole('button', { name: '往前一個月' }).click();
  await expect(label).toHaveText(l0);
  await box.getByRole('radio', { name: '12 個月' }).click();
  await expect(svg.locator('text', { hasText: /^\d+ 月$/ })).toHaveCount(12);
  await box.getByRole('radio', { name: '6 個月' }).click();
  // by category
  await box.getByRole('radio', { name: '依類別' }).click();
  for (const c of ['客戶', '生產', '出貨', '正式驗證']) await expect(svg.locator('text', { hasText: new RegExp('^' + c + '$') })).toHaveCount(1);
  // 月份格: the dates of each month by day
  await box.getByRole('radio', { name: '依案子' }).click();
  await box.getByRole('radio', { name: '月份格', exact: true }).click();
  const cell = box.locator(`.v2f-ev-cell[data-month="${iso(5).slice(0, 7)}"] .v2f-ev-chip[data-kd="${ids[0]}"]`);
  await expect(cell.locator('b')).toHaveText(String(Number(iso(5).slice(8))));
  await expect(box.locator('.v2f-ev-out')).toContainText('範圍外還有 1 個事件');
  expect(errors).toEqual([]);
});

test('KD11: the list (with the project), CSV, the empty board and the sample; undo', async ({ page }) => {
  const { app, errors, f } = await plan(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  const box = app.locator('#view > .v2f-events');
  await box.getByRole('button', { name: '載入車用範例' }).click();
  await expect.poll(() => f.evaluate(() => model.keyDates.length)).toBeGreaterThan(5);
  const n = await f.evaluate(() => model.keyDates.length);
  await box.getByRole('radio', { name: '清單', exact: true }).click();
  const rows = box.locator('.v2f-ev-list tbody tr');
  await expect(rows).toHaveCount(n);
  await expect(box.locator('.v2f-ev-list th')).toHaveText(['日期', '名稱', '案子', '類別', '狀態', '距今', '刪除']);
  // CSV: every date, with its project
  await f.evaluate(() => { const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__e2eLastDownload = this.download; return click.call(this); }; });
  const [dl] = await Promise.all([page.waitForEvent('download'), box.getByRole('button', { name: '匯出 CSV' }).click()]);
  expect(await f.evaluate(() => window.__e2eLastDownload)).toMatch(/^[^\\/:*?"<>|]+\.csv$/);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  const lines = csv.slice(1).trim().split('\r\n');
  expect(lines[0]).toBe('日期,名稱,案子,類別,狀態,距今');
  expect(lines.length).toBe(n + 1);
  // one undo removes the sample
  await f.evaluate(() => undo());
  await expect.poll(() => f.evaluate(() => (model.keyDates || []).length)).toBe(0);
  await expect(box.locator('.v2f-ev-empty')).toBeVisible();
  await expect(box.getByRole('button', { name: '＋ 新增一列' })).toBeVisible();   // the list's way in
  // back to the timeline: the board goes away, the canvas is usable again
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="timeline"]').click();
  await expect(box).toBeHidden();
  expect(await f.evaluate(() => [...document.querySelectorAll('#view > *')].some(e => e.inert))).toBe(false);
  expect(errors).toEqual([]);
});

test('KD11: export: the dialog says what it makes; the SVG is the window in the way shown, with the legend', async ({ page }) => {
  const { app, errors, f } = await plan(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  expect(await f.evaluate(() => { try { window.afEventsSvg(); return 'ok'; } catch (e) { return e.message; } })).toBe('請先新增關鍵日期，再預覽或匯出圖片。');
  const { ids } = await seed(f);
  const dialog = app.locator('#scheduleExportDialog');
  await app.getByRole('button', { name: '匯出' }).first().click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.se-subtitle')).toHaveText('事件總表：目前範圍與畫法（時間刻度或月份格）的事件，附類別圖例；不包含編輯介面。');
  await expect(app.locator('#seImage')).toBeVisible();
  await app.locator('#seFormat').selectOption('svg');
  const [dl] = await Promise.all([page.waitForEvent('download'), app.locator('#seDownload').click()]);
  const svg = fs.readFileSync(await dl.path(), 'utf8');
  for (const t of ['v2f-ev-chart', 'v2f-ev-legend', '12.3" 數位儀表', 'W-HUD', '5 個事件', '依案子', '→ ' + iso(400).slice(5).replace('-', '/')]) expect(svg).toContain(t);
  expect(svg).not.toContain('axis-task');
  // 月份格 as a picture: the same cells
  await dialog.getByRole('button', { name: '取消' }).click();
  await f.evaluate(() => window.afEvents.mode('grid'));
  const g = await f.evaluate(() => window.afEventsSvg().source);
  expect(g).toContain('v2f-ev-chart');
  expect(g).toContain('>' + Number(iso(12).slice(8)) + '</tspan> Design rev…');   // five characters: a letter counts half
  // the width stays the same however far the dates go
  const w = await f.evaluate(() => window.afEventsSvg().width);
  await f.evaluate(d => window.afKeyDates.add({ title: '更後面', date: d, cat: 'prod' }), iso(900));
  expect(await f.evaluate(() => window.afEventsSvg().width)).toBe(w);
  void ids;
  expect(errors).toEqual([]);
});
