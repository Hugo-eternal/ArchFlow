// UX8 (critique 2026-12-08 E3): 預覽輸出 and the export result were at the end of the scrolling body (under the fold);
// they are now in the footer next to 匯出檔案.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

for (const [w, h] of [[1440, 900], [1366, 768]]) {
  test(`export footer: preview and result visible at ${w} × ${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { start: '範本' });
    await app.getByRole('button', { name: '匯出', exact: true }).click();
    await expect(app.getByRole('button', { name: '放大預覽' })).toBeInViewport({ ratio: 1 });
    await Promise.all([page.waitForEvent('download'), app.locator('#doExport').click()]);
    const st = app.locator('#exportDialog .export-foot #exportStatus');
    await expect(st).toHaveText(/^已匯出 \d+ × \d+ px。$/);
    await expect(st).toBeInViewport();
    await expect(st).toHaveClass(/is-ok/);
    expect(errors).toEqual([]);
  });
}
