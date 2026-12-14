// PQ15 (power-sequence audit 2026-12-14): a row's colour popover did not close with Esc or a click elsewhere, a colour
// picked with the keyboard dropped the focus, and the options were named by their codes.
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

test('power sequence: the colour popover closes with Esc or a click outside and names its colours', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { name: 'E2E 色票', type: '上電時序設計', start: '範本' });
  await expect.poll(() => page.frame({ name: 'af2-seq-frame' })?.evaluate(() => document.querySelectorAll('.tbl-wrap tbody tr:not(.sub)').length).catch(() => 0)).toBeGreaterThan(2);
  const sq = page.frame({ name: 'af2-seq-frame' });
  const swatch = sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(2).getByRole('button', { name: /^顏色：/ });
  const pop = sq.locator('.swatch-pop');
  await expect(swatch).toHaveAttribute('aria-haspopup', 'true');
  await expect(swatch).toHaveAttribute('aria-expanded', 'false');
  // open with the keyboard: the focus goes to the current colour; Esc closes and gives the focus back
  await sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(2).locator('td').first().click({ position: { x: 2, y: 2 } });
  await swatch.focus(); await page.keyboard.press('Enter');
  await expect(pop).toBeVisible();
  await expect(swatch).toHaveAttribute('aria-expanded', 'true');
  await expect(pop.getByRole('button', { name: '藍' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);                                        // stayed open
  await expect(swatch).toBeFocused();
  expect(await sq.evaluate(() => !!document.querySelector('.tbl-wrap tbody tr.is-sel'))).toBe(true);   // Esc did not clear the row
  // pick 綠 with the keyboard: the focus returns to the swatch, which says the new colour
  await page.keyboard.press('Enter');
  await expect(pop.getByRole('button', { name: '藍' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(pop.getByRole('button', { name: '綠' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(pop).toHaveCount(0);
  await expect(sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(2).getByRole('button', { name: '顏色：綠' })).toBeFocused();   // was <body>
  expect(await engine(page).evaluate(() => model.sequence.rails[2].color)).toBe('#2E6E62');
  // a click outside closes it
  await swatch.click();
  await expect(pop).toBeVisible();
  await sq.locator('.tbl-wrap thead').first().click();
  await expect(pop).toHaveCount(0);
  expect(errors).toEqual([]);
});
