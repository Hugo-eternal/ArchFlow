// KD4: the third schedule view 事件 shows the key dates by category on a time scale (or as a list), exports a CSV and
// a picture; without key dates it offers 新增關鍵日期 and 載入範例事件.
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

test('KD4: empty state, sample events, lanes by category, list, CSV, selection, and the view is kept', async ({ page }) => {
  const { app, errors, f } = await plan(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  const box = app.locator('#view > .v2f-events');
  await expect(box).toBeVisible();
  expect(await f.evaluate(() => window.afScheduleView())).toBe('events');
  // the task tools are hidden, 新增關鍵日期 stays
  await expect(app.locator('.af2-cmdbar [data-cmd="add"]')).toBeHidden();
  await expect(app.locator('.af2-cmdbar .v2f-kd-add')).toBeVisible();
  // empty state
  await expect(box.locator('.v2f-ev-empty strong')).toHaveText('事件時程還沒有關鍵日期');
  await box.getByRole('button', { name: '載入範例事件' }).click();
  await expect.poll(() => f.evaluate(() => model.keyDates.length)).toBe(10);
  // chart: one lane per category in use, the merged pair 樣品 A / B (one day apart) shows +1
  const svg = box.locator('svg.v2f-ev-svg');
  await expect(svg).toBeVisible();
  for (const c of ['客戶', '生產', '出貨', '正式驗證']) await expect(svg.locator('text', { hasText: new RegExp('^' + c + '$') })).toHaveCount(1);
  await expect(svg.locator('text', { hasText: /^\+1$/ })).toHaveCount(1);
  await expect(svg.locator('text', { hasText: /^今天/ })).toHaveCount(1);
  // the past and done kickoff is faded
  const kick = await f.evaluate(() => model.keyDates.find(k => k.title === '客戶 Kickoff').id);
  await expect(svg.locator(`.v2f-ev-kd[data-kd="${kick}"]`)).toHaveAttribute('opacity', '0.45');
  // pressing a date selects it (KD2 panel)
  const gate = await f.evaluate(() => model.keyDates.find(k => k.title === '客戶 Gate 2').id);
  await svg.locator(`.v2f-ev-kd[data-kd="${gate}"] path`).click();
  await expect(app.locator('#inspector .v2f-kd-panel strong')).toHaveText('客戶 Gate 2');
  await expect(svg.locator(`.v2f-ev-kd[data-kd="${gate}"]`)).toHaveClass(/sel/);
  // list
  await box.getByRole('radio', { name: '清單' }).click();
  const rows = box.locator('.v2f-ev-list tbody tr');
  await expect(rows).toHaveCount(10);
  await expect(rows.first().locator('[name="evTitle"]')).toHaveValue('客戶 Kickoff');
  await expect(rows.first().locator('[name="evStatus"]')).toHaveValue('done');
  await expect(box.locator(`tr[data-kd="${gate}"]`)).toHaveClass(/sel/);
  await rows.nth(1).locator('.v2f-ev-left').click();
  await expect(app.locator('#inspector .v2f-kd-panel strong')).toHaveText('試產開始');
  // CSV
  await f.evaluate(() => { const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__e2eLastDownload = this.download; return click.call(this); }; });
  const [dl] = await Promise.all([page.waitForEvent('download'), box.getByRole('button', { name: '匯出 CSV' }).click()]);
  expect(await f.evaluate(() => window.__e2eLastDownload)).toMatch(/^[^\\/:*?"<>|]+\.csv$/);   // the browser names iframe downloads itself
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  const lines = csv.slice(1).trim().split('\r\n');
  expect(lines[0]).toBe('日期,名稱,類別,狀態,距今');
  expect(lines.length).toBe(11);
  expect(lines[1]).toContain(',客戶 Kickoff,客戶,已完成,');
  // one undo removes the sample
  await f.evaluate(() => undo());
  await expect.poll(() => f.evaluate(() => (model.keyDates || []).length)).toBe(0);
  await expect(box.locator('.v2f-ev-empty')).toBeVisible();
  // back to the timeline: the overlay goes away, the canvas is usable again
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="timeline"]').click();
  await expect(box).toBeHidden();
  await expect(app.locator('.af2-cmdbar [data-cmd="add"]')).toBeVisible();
  expect(await f.evaluate(() => [...document.querySelectorAll('#view > *')].some(e => e.inert))).toBe(false);
  expect(errors).toEqual([]);
});

test('KD4: export in the event view: the dialog says so and the SVG has the lanes and the legend', async ({ page }) => {
  const { app, errors, f } = await plan(page);
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="events"]').click();
  expect(await f.evaluate(() => { try { window.afEventsSvg(); return 'ok'; } catch (e) { return e.message; } })).toBe('請先新增關鍵日期，再預覽或匯出圖片。');
  await app.locator('#view > .v2f-events').getByRole('button', { name: '載入範例事件' }).click();
  const dialog = app.locator('#scheduleExportDialog');
  await app.getByRole('button', { name: '匯出' }).first().click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.se-subtitle')).toHaveText('事件時程：依類別分列的關鍵日期，附類別圖例；不包含編輯介面。');
  await expect(app.locator('#seImage')).toBeVisible();
  await app.locator('#seFormat').selectOption('svg');
  const [dl] = await Promise.all([page.waitForEvent('download'), app.locator('#seDownload').click()]);
  const svg = fs.readFileSync(await dl.path(), 'utf8');
  expect(svg).toContain('v2f-ev-chart');
  expect(svg).toContain('v2f-ev-legend');
  for (const t of ['10 個關鍵日期', '客戶 Gate 2', '量產開始', '正式驗證']) expect(svg).toContain(t);
  expect(svg).not.toContain('axis-task');
  expect(errors).toEqual([]);
});
