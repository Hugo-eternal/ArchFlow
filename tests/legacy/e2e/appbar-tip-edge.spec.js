// PQ26 (power-sequence audit 2026-12-14): the tooltip of 「說明與快速鍵（?）」 ran past the right edge and made the app
// wider than the window; 顯示 → 壓縮長間隔 in the power-sequence editor then moved the whole app 33 px left.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('app bar: the tooltips at the right edge stay inside the window', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 提示', type: '上電時序設計', start: '範本' });
  const help = app.locator('.af2-appbar [data-tip^="說明與快速鍵"]');
  await expect(help).toHaveClass(/v2f-tip-end/);
  const over = await help.evaluate(e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e, '::before'); return b.right - parseFloat(s.right || '0') - innerWidth; });
  expect(over).toBeLessThanOrEqual(0);
  expect(await engine(page).evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const sq = page.frame({ name: 'af2-seq-frame' });
  await sq.locator('.cmd button.tool[title="顯示"]').click();
  await sq.getByRole('menuitemcheckbox', { name: /壓縮長間隔/ }).click();
  await page.keyboard.press('Escape');
  expect(await engine(page).evaluate(() => [document.scrollingElement.scrollLeft, document.body.scrollLeft])).toEqual([0, 0]);   // was 33
  expect(errors).toEqual([]);
});
