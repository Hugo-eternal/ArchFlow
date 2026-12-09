// GT5: in the Gantt view, 匯出與預覽 makes the Gantt chart (PNG / SVG); in the timeline view it is unchanged.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, createProject } from './helpers.js';

test('export in the Gantt view: the dialog says so and the downloaded SVG is the Gantt chart; the timeline view is unchanged', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  const dialog = app.locator('#scheduleExportDialog'), sub = dialog.locator('.se-subtitle');
  // timeline view: as before
  await app.getByRole('button', { name: '匯出' }).first().click();
  await expect(dialog).toBeVisible();
  await expect(sub).toHaveText('完整分支圖，包含手動調整後的位置；不包含編輯介面。');
  await dialog.getByRole('button', { name: '取消' }).click();
  // Gantt view
  await app.locator('.af2-cmdbar .v2f-viewseg [data-view="gantt"]').click();
  await app.getByRole('button', { name: '匯出' }).first().click();
  await expect(sub).toHaveText('甘特圖：每個任務一列，刻度依目前的週／日；不包含編輯介面。');
  await expect(app.locator('#seImage')).toBeVisible();
  await expect(app.locator('#seMeta')).toContainText('px');
  await app.locator('#seFormat').selectOption('svg');
  await expect(app.locator('#seDownload')).toHaveText('下載 SVG');
  await expect(app.locator('#seDownload')).toBeEnabled();
  const [dl] = await Promise.all([page.waitForEvent('download'), app.locator('#seDownload').click()]);
  const svg = fs.readFileSync(await dl.path(), 'utf8');
  expect(svg).toContain('v2f-gx-body');
  for (const t of ['入門時程', '規劃', '設計', '開發', '測試', '發行']) expect(svg).toContain(t);
  expect(svg).not.toContain('axis-task');
  expect(errors).toEqual([]);
});
