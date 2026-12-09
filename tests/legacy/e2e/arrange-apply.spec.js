// UX14 (critique 2026-12-08 A2): the 整理預覽 apply button was below the fold at 1440 × 900.
import { test, expect } from '@playwright/test';
import { openIndex } from './helpers.js';

test('整理預覽: 確認套用 is visible without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  // the automotive example: the dialog's metrics and notes are tallest there
  await app.getByRole('textbox', { name: '專案名稱' }).last().fill('E2E 整理');
  await app.getByRole('radio', { name: /車用顯示器架構/ }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  await page.waitForTimeout(800);
  await app.getByRole('button', { name: '整理預覽' }).click();
  await expect(app.locator('#v4Dialog')).toBeVisible();
  await expect(app.locator('#v4Apply')).toBeInViewport({ ratio: 1 });
  await expect(app.locator('#v4Cancel')).toBeInViewport({ ratio: 1 });
  expect(errors).toEqual([]);
});
