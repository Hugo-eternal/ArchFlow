// PQ5 (power-sequence audit 2026-12-14; AQ19 in the sequence editor): the 「已刪除…［復原］」 notice stayed after Ctrl+Z or a
// later edit, and its 「復原」 then undid another step. It now closes then, and its 「復原」 undoes only that deletion.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('power sequence: the deletion notice closes on undo or a later edit and undoes only its deletion', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 時序通知', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => document.querySelectorAll('.tbl-wrap tbody tr:not(.sub)').length).catch(() => 0)).toBeGreaterThan(4);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const row = i => sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(i);
  const names = () => engine(page).evaluate(() => model.sequence.rails.map(r => r.name));
  const toast = app.locator('.af2-toasts .af2-toast', { hasText: '已刪除' });
  const remove = async i => { await row(i).locator('td').first().click({ position: { x: 2, y: 2 } }); await page.keyboard.press('Delete'); await expect(toast).toBeVisible(); };
  const start = await names();
  // delete, then Ctrl+Z: the notice closes
  await remove(3);
  await page.keyboard.press('Control+z');
  await expect.poll(names).toEqual(start);
  await expect(toast).toHaveCount(0);                                     // stayed, and its 復原 undid the step before
  // delete, then rename another row: the notice closes, the rename stays
  await remove(3);
  const name = row(0).locator('input.cell').first();
  await name.click(); await name.fill('RENAMED'); await page.keyboard.press('Enter');
  await expect.poll(async () => (await names())[0]).toBe('RENAMED');
  await expect(toast).toHaveCount(0);                                     // its 復原 undid the rename
  // delete, then the notice's 復原: only the deletion is undone
  const before = await names();
  await remove(3);
  await toast.locator('.af2-toast-action').click();
  await expect.poll(names).toEqual(before);
  expect(errors).toEqual([]);
});
