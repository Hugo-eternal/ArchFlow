// PQ12 (power-sequence audit 2026-12-14): with a row selected, Enter on a toolbar button renamed the row and → on the
// 上電／斷電／合併 control changed the row's delay. Keys on a button, radio or menu now belong to that element.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('power sequence: Enter on a button and arrows on the mode control act on them, not on the selected row', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序按鍵', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => document.querySelectorAll('.tbl-wrap tbody tr:not(.sub)').length).catch(() => 0)).toBeGreaterThan(3);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const rails = () => engine(page).evaluate(() => model.sequence.rails.map(r => [r.name, r.on.delay]));
  await sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(2).locator('td').first().click({ position: { x: 2, y: 2 } });
  const start = await rails();
  // Enter on 新增電源軌 adds a rail (was: rename the selected row)
  const add = sq.getByRole('button', { name: '新增電源軌' }).first();
  await add.focus();
  await expect(add).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await rails()).length).toBe(start.length + 1);
  // → → on 上電 picks 合併 (was: the selected row's delay +1 ms)
  await sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(2).locator('td').first().click({ position: { x: 2, y: 2 } });
  const before = await rails();
  const on = sq.getByRole('radio', { name: '上電' }).first();
  await on.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(sq.getByRole('radio', { name: '合併' }).first()).toBeFocused();
  await expect(sq.getByRole('radio', { name: '合併' }).first()).toHaveAttribute('aria-checked', 'true');
  expect(await rails()).toEqual(before);
  expect(errors).toEqual([]);
});
