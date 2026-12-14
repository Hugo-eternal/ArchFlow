// PQ25 (power-sequence audit 2026-12-14; user: A): the power-sequence export was named 「專案_上電時序_Word_A4 頁寬.svg」
// (no project, the preset in the name) and its dialog closed after the download.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('power sequence: export files are named 專案 - 設計（檢視） and the dialog stays open', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序檔名', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!window.afSeqApi).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await sq.evaluate(() => window.afSeqApi.openExport());
  await sq.getByRole('radio', { name: 'SVG 向量' }).click();
  // the editor downloads through a link in its srcdoc frame, whose download name Playwright does not report: read the link
  await sq.evaluate(() => { const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { window.__name = this.download; return click.call(this); }; });
  await Promise.all([page.waitForEvent('download'), sq.getByRole('button', { name: '下載 SVG' }).click()]);
  const design = await page.frame({ name: 'app' }).evaluate(() => currentDesign().name);
  expect(await sq.evaluate(() => window.__name)).toBe(`E2E 時序檔名 - ${design}（上電時序）.svg`);   // was 「E2E 時序檔名_上電時序_Word_A4 頁寬」
  await expect(sq.getByRole('button', { name: '下載 SVG' })).toBeVisible();     // the dialog closed
  expect(errors).toEqual([]);
});
