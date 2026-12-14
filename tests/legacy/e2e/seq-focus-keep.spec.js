// PQ16 (power-sequence audit 2026-12-14): the focus fell to the editor's body after deleting a row with its button,
// moving a row to the top and renaming on the chart. It now stays on a control of the same place.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('power sequence: the focus stays in the table after delete, move to the top and a rename on the chart', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序焦點', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => document.querySelectorAll('.tbl-wrap tbody tr:not(.sub)').length).catch(() => 0)).toBeGreaterThan(4);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const row = i => sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(i);
  const nameOf = i => row(i).locator('input.cell').first().inputValue();
  // delete row 2 with its button: the focus goes to 刪除 of the row now in its place
  const next = await nameOf(3);
  await row(2).getByRole('button', { name: '刪除' }).focus();
  await page.keyboard.press('Space');
  await expect.poll(() => nameOf(2)).toBe(next);
  await expect(row(2).getByRole('button', { name: '刪除' })).toBeFocused();   // was <body>
  // 上移 on row 1 moves it to the top: 上移 is disabled there, the focus goes to 下移 of the same row
  const moved = await nameOf(1);
  await row(1).getByRole('button', { name: '上移' }).focus();
  await page.keyboard.press('Space');
  await expect.poll(() => nameOf(0)).toBe(moved);
  await expect(row(0).getByRole('button', { name: '下移' })).toBeFocused();
  // rename on the chart, Enter: the focus goes to the row's name in the table
  const name = await nameOf(3);
  await sq.locator('svg text', { hasText: name }).first().dblclick();
  await expect(sq.locator('.inline-name')).toBeFocused();
  await page.keyboard.type('X'); await page.keyboard.press('Enter');
  await expect(sq.locator('.tbl-wrap tbody tr.is-sel:not(.sub) input.cell').first()).toBeFocused();
  expect(errors).toEqual([]);
});
