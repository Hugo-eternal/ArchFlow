// SD11 (使用者 2026-12-10: 圖片尺寸過大): a PNG too large at the chosen resolution is made at the largest one that fits,
// and the dialog says so, instead of showing no preview at all.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('SD11: a Gantt chart too wide for 2x is exported at a lower resolution, said in the dialog', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^專案時程設計/ }).click();
  await app.getByRole('radio', { name: /產品開發流程/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await expect(app.locator('#af2-layer .af2-start')).toHaveCount(0);
  const f = engine(page);
  // a task running two years, the Gantt chart at the 日 scale
  await f.evaluate(() => { const n = model.nodes.find(n => n.title === '量產發行'); n.timeType = 'range'; n.startDate = n.deadline || n.endDate; n.endDate = new Date((Date.parse(n.startDate + 'T00:00:00Z') / 864e5 + 730) * 864e5).toISOString().slice(0, 10); render(); commit(); window.afScheduleView('gantt'); });
  await app.locator('#view > .v2f-gantt .v2f-gt-zoom [data-zoom="day"]').click();
  const w = await f.evaluate(() => window.afGanttSvg().width);
  expect(w * 2).toBeGreaterThan(16000);
  await app.getByRole('button', { name: '匯出' }).first().click();
  const dialog = app.locator('#scheduleExportDialog');
  await expect(dialog).toBeVisible();
  await app.locator('#seFormat').selectOption('png');
  await app.locator('#seScale').selectOption('2');
  await expect(app.locator('#seImage')).toBeVisible();
  await expect(app.locator('#seMeta')).toContainText('已自動降為');
  const px = await app.locator('#seMeta').textContent();
  expect(Number(px.split(' × ')[0])).toBeLessThanOrEqual(16000);
  await expect(app.locator('#seDownload')).toBeEnabled();
  expect(errors).toEqual([]);
});
