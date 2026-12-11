// module: export — v2-fix U8 (UI review): the sticky 匯出檔案 button covered 透明背景／加入線路圖例 and the
// readability advice came before the common options. The button is now in a footer outside the scrolling
// options; resolution and the two check boxes come right after format and layout, then the advice and preview.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('export dialog layout', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await settle(page);                                               // under load the first click could come before the editor was ready
  await app.getByRole('button', { name: '匯出' }).first().click();
  const f = engine(page);
  await expect(app.locator('#exportDialog')).toBeVisible();
  const r = await f.evaluate(() => {
    const body = document.querySelector('#exportDialog .dialog-body').getBoundingClientRect(), d = document.getElementById('exportDialog').getBoundingClientRect();
    const btn = document.getElementById('doExport'), b = btn.getBoundingClientRect(), y = id => document.getElementById(id).getBoundingClientRect().top;
    return { inBody: !!btn.closest('.dialog-body'), visible: b.top >= d.top && b.bottom <= d.bottom + 0.5, below: b.top >= body.bottom - 0.5, order: y('scaleRow') < y('transparentExport') && y('transparentExport') < y('readability') && y('readability') < y('previewExport') };
  });
  expect(r).toEqual({ inBody: false, visible: true, below: true, order: true });
  await app.locator('#transparentExport').check();
  expect(errors).toEqual([]);
});
