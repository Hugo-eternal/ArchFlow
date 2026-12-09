// module: export — v2-fix N5: the export button stays visible at the bottom of the export dialog,
// also on a short window (V2.10.1: it was below the fold and needed scrolling).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

for (const height of [900, 680]) {
  test(`export button visible without scrolling (window height ${height})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { start: '範本' });
    await engine(page).evaluate(() => document.getElementById('exportBtn').click());
    const dialog = app.locator('#exportDialog');
    await expect(dialog).toBeVisible();
    const r = await engine(page).evaluate(() => { const d = document.getElementById('exportDialog').getBoundingClientRect(), b = document.getElementById('doExport').getBoundingClientRect(); return { inside: b.top >= d.top && b.bottom <= d.bottom, text: document.getElementById('readability').textContent }; });
    expect(r.inside).toBe(true);
    expect(r.text).not.toContain('此為尺寸估算');
    await expect(app.getByRole('button', { name: '下載 PNG' })).toBeInViewport();   // AC3: was 匯出檔案
    expect(errors).toEqual([]);
  });
}
