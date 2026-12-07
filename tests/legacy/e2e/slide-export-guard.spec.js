// module: export — v2-fix FB2: with an actual-size slide frame, blocks outside it were left out of the exported file
// without a word. Now 「匯出檔案」 first asks in the dialog: export the whole drawing, the frame only, or cancel.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openIndex, engine, createProject } from './helpers.js';

test('blocks outside an actual-size slide frame: export asks first', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await app.getByRole('button', { name: '知道了' }).click().catch(() => {});
  await app.getByRole('checkbox', { name: '在畫布顯示投影片框' }).click();
  const f = engine(page);
  await expect.poll(() => f.evaluate(() => window.afSlide.conf().on && !window.afSlide.conf().fit)).toBe(true);
  // nothing outside yet: no question, the file is written
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await app.locator('#exportFormat').selectOption('svg');
  await expect(app.locator('#exportPage option:checked')).toContainText('投影片框');
  const [d0] = await Promise.all([page.waitForEvent('download'), app.locator('#doExport').click()]);
  expect(d0).toBeTruthy();
  await expect(app.locator('#v2fSlideGuard')).toHaveCount(0);
  await page.keyboard.press('Escape');
  // move one block far outside the frame
  const name = await f.evaluate(() => { const n = model.nodes[0]; n.x += 3000; render(); commit(); window.afSlide.draw(); return n.partNumber || n.title; });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await app.locator('#exportFormat').selectOption('svg');
  await expect(app.locator('#exportPage option:checked')).toContainText('投影片框');
  let downloads = 0; page.on('download', () => downloads++);
  await app.locator('#doExport').click();
  const guard = app.getByRole('alertdialog');
  await expect(guard).toContainText('投影片框外有 1 個方塊');
  await expect(guard.getByRole('button', { name: '改匯出整張圖' })).toBeFocused();
  await expect(guard.getByRole('button', { name: '改匯出整張圖' })).toHaveText('改匯出整張圖（2560 × 1440）'); // CR14: the slide's page size
  // cancel: nothing is written
  await guard.getByRole('button', { name: '取消' }).click();
  await expect(guard).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(downloads).toBe(0);
  // frame only: written, without the block outside
  await app.locator('#doExport').click();
  const [d1] = await Promise.all([page.waitForEvent('download'), guard.getByRole('button', { name: '仍只匯出框內' }).click()]);
  const p1 = info.outputPath('frame.svg'); await d1.saveAs(p1);
  expect(fs.readFileSync(p1, 'utf8')).toContain('viewBox="0 0 2560 1440"'); // the slide page
  await expect(guard).toHaveCount(0);
  // whole drawing: the page switches away from the slide frame and the block is in the file
  await app.locator('#doExport').click();
  const [d2] = await Promise.all([page.waitForEvent('download'), guard.getByRole('button', { name: '改匯出整張圖' }).click()]);
  const p2 = info.outputPath('whole.svg'); await d2.saveAs(p2);
  await expect(app.locator('#exportPage option:checked')).not.toContainText('投影片框');
  expect(await app.locator('#exportPage').inputValue()).toBe('2560x1440');
  expect(fs.readFileSync(p2, 'utf8')).toContain(name);
  expect(fs.readFileSync(p2, 'utf8')).not.toBe(fs.readFileSync(p1, 'utf8'));
  // the whole-drawing export no longer asks
  const [d3] = await Promise.all([page.waitForEvent('download'), app.locator('#doExport').click()]);
  expect(d3).toBeTruthy();
  await expect(guard).toHaveCount(0);
  // CR14: a 4:3 frame has no page of its size in the list: the whole drawing is exported at the drawing's own size
  await page.keyboard.press('Escape');
  await f.evaluate(() => { window.afSlide.set({ ratio: '4:3' }); window.afSlide.draw(); });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await app.locator('#exportFormat').selectOption('svg');
  await expect(app.locator('#exportPage option:checked')).toContainText('投影片框');
  await app.locator('#doExport').click();
  await expect(guard.getByRole('button', { name: '改匯出整張圖' })).toHaveText('改匯出整張圖（原始圖面大小）');
  const [d4] = await Promise.all([page.waitForEvent('download'), guard.getByRole('button', { name: '改匯出整張圖' }).click()]);
  expect(d4).toBeTruthy();
  expect(await app.locator('#exportPage').inputValue()).toBe('native');
  expect(errors).toEqual([]);
});
