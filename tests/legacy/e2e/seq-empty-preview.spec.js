// PQ33 (power-sequence audit 2026-12-14): a blank sequence said 「0 ms · 0 項」, and the start screen always previewed
// the 入門 MCU 系統 rows whichever template was picked.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('power sequence: the start preview follows the template; a blank design says it has no rows', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await app.getByRole('radio', { name: /^上電時序設計/ }).click();
  await app.getByRole('radio', { name: '範本' }).first().click();
  const titles = () => app.locator('.af2-board-stage svg text.af2-s-title').allTextContents();
  await app.locator('.af2-choices .af2-choice', { hasText: '車用顯示控制器' }).click();
  await expect.poll(titles).toEqual(['VBAT（KL30）', 'KL15 點火', 'WAKE 喚醒', '5V0 預穩壓']);   // was VIN 5V0 3V3 RESET
  await app.locator('.af2-choices .af2-choice', { hasText: 'LCD 面板時序' }).click();
  await expect.poll(async () => (await titles())[0]).toBe('VDD 邏輯電源');
  await createProject(page, app, { name: 'E2E 空白時序', type: '上電時序設計', start: '空白設計' });
  await expect(app.getByText('尚無項目：用上方的「新增電源軌」或「範本」開始。')).toBeVisible();   // was 0 ms · 0 項
  expect(errors).toEqual([]);
});
