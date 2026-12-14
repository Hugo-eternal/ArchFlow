// PQ32 (power-sequence audit 2026-12-14): the splitter could not be used from the keyboard, the chart frame had no
// name, and the editor's menus could not be entered with the arrow keys.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('power sequence: splitter, chart frame and menus work from the keyboard', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序鍵盤', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => !!document.querySelector('.splitter')).catch(() => false)).toBe(true);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const split = sq.getByRole('separator', { name: '調整時序表高度' });
  await split.focus();
  await expect(split).toBeFocused();
  const h0 = Number(await split.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowUp');
  await expect.poll(async () => Number(await split.getAttribute('aria-valuenow'))).toBe(h0 + 20);
  await expect(sq.getByRole('group', { name: '時序圖' })).toBeVisible();
  // 顯示 menu: ↓ opens it at its first item, ↓ moves, Esc closes it and returns to the button
  const view = sq.locator('.cmd button.tool[title="顯示"]');
  await expect(view).toHaveAttribute('aria-haspopup', 'menu');
  await view.focus();
  await page.keyboard.press('ArrowDown');
  const items = sq.locator('[role=menu] [role^=menuitem]');
  await expect(items.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sq.locator('[role=menu]')).toHaveCount(0);
  await expect(view).toBeFocused();
  expect(errors).toEqual([]);
});
