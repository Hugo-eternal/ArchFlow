// UX9 (critique 2026-12-08 E1): the export UIs now share one layout and one vocabulary: the architecture dialog has a
// live preview pane like the schedule, the schedule uses 輸出版面 / 1× 2× 3× / JSON 專案（所有設計）, and the flowchart
// export dialog (UX19; a menu before) says its JSON is this flowchart only.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('architecture export: live preview follows the options', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  const dlg = app.locator('#exportDialog');
  await expect(dlg.locator('.dialog-head strong')).toHaveText('匯出與預覽');
  const pane = dlg.locator('.v2f-xp-pane');
  await expect(pane).toBeVisible();
  await expect(pane.locator('img')).toHaveAttribute('src', /^blob:/);
  await expect(pane.locator('.v2f-xp-size')).toHaveText('5120 × 2880 px');   // AC3: 2× by default, like the other designs
  const src1 = await engine(page).evaluate(() => window.afExportPane.src());
  await app.locator('#exportPage').selectOption('1600x900');
  await expect(pane.locator('.v2f-xp-size')).toHaveText('3200 × 1800 px');
  await app.locator('#exportScale').selectOption('1');
  await expect(pane.locator('.v2f-xp-size')).toHaveText('1600 × 900 px');
  expect(await engine(page).evaluate(() => window.afExportPane.src())).not.toBe(src1);
  await app.locator('#exportFormat').selectOption('json');
  await expect(pane.locator('.v2f-xp-size')).toHaveText('JSON 沒有圖片預覽');
  expect(errors).toEqual([]);
});

test('narrow window: one column, no preview pane', async ({ page }) => {
  await page.setViewportSize({ width: 860, height: 800 });
  const { app } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  await engine(page).evaluate(() => document.getElementById('exportBtn').click());
  await expect(app.locator('#exportDialog')).toBeVisible();
  await expect(app.locator('#exportDialog .v2f-xp-pane')).toBeHidden();
});

test('schedule and flowchart exports use the same words', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '專案時程設計', start: '範本' });
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  await expect(app.locator('#sePage').locator('xpath=..')).toContainText('輸出版面');
  expect(await app.locator('#seScale option').allTextContents()).toEqual(['1×', '2×（高解析度）', '3×']);
  expect(await app.locator('#seFormat option').allTextContents()).toContain('JSON 專案（所有設計）');
  await page.keyboard.press('Escape');
  // a flowchart design in the same project
  await app.locator('.af2-design-add').click();
  await app.locator('#managedDesignType').selectOption('flowchart');
  await app.getByRole('button', { name: '儲存設計' }).click();
  await expect.poll(() => !!page.frame({ name: 'af2-flow-frame' })).toBe(true);
  await app.getByRole('button', { name: '匯出', exact: true }).click();
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect(fl.locator('#afFlowExport [name=afxFormat][value=json]').locator('xpath=..')).toContainText('JSON（只含這張流程圖）可再開啟編輯，不含圖片；整個專案請用「儲存」');   // 匯出與預覽 (UX19)
  expect(errors).toEqual([]);
});
