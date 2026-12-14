// module: designs:sequence — v2-fix VS11 (form-control scan 2026-12-10): at a 1024 px window the power-sequence table
// squeezed its columns and cut the type menu (「控制訊號 ↑」, "Signal ↑"), the name "Peripheral enable" and the
// "starts after" menu, and in English the number columns cut 3.3, 1.8 and 1.5. The columns now have minimum
// widths (the table already scrolls sideways).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

const cutCells = () => [...document.querySelectorAll('.tbl tbody .cell')].filter(e => e.getClientRects().length && !e.disabled).flatMap(e => {
  const cs = getComputedStyle(e);
  if (e.tagName !== 'SELECT') return e.scrollWidth > e.clientWidth + 1 ? ['input ' + e.value] : [];
  const c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const t = e.options[e.selectedIndex]?.text || '';
  return c.measureText(t).width + parseFloat(cs.paddingLeft) + 20 > e.clientWidth ? ['select ' + t] : [];
});

test('power-sequence table cells are not cut at 1024 px in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '上電時序設計', start: null });
  const seq = () => page.frame({ name: 'af2-seq-frame' });
  await expect.poll(() => seq()?.evaluate(() => document.querySelectorAll('.tbl tbody .cell').length).catch(() => 0) ?? 0).toBeGreaterThan(5);
  expect(await seq().evaluate(cutCells), 'zh').toEqual([]);
  await app.getByRole('radio', { name: 'EN' }).first().click();
  await expect(app.getByRole('button', { name: 'Export', exact: true })).toBeVisible({ timeout: 20000 });
  await expect.poll(() => seq()?.evaluate(() => document.querySelectorAll('.tbl tbody .cell').length).catch(() => 0) ?? 0).toBeGreaterThan(5);
  await settle(page);
  expect(await seq().evaluate(cutCells), 'en').toEqual([]);
  expect(await engine(page).evaluate(() => window.afFrameClipboard.fixes().find(f => f.id === 'VS11 table column minimums').state)).toBe('applied');
  expect(errors).toEqual([]);
});

// PQ17 (power-sequence audit 2026-12-14): 「控制訊號 ↑ 可回落」 was cut at 1366 (and "Signal ↑ may drop" at 1440), and
// long names and notes could not be read whole without editing them.
test('PQ17: the longest type fits at 1366 px; text cells show their whole value as a title', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const { app, errors } = await openIndex(page);
  await app.getByRole('textbox', { name: '專案名稱' }).last().fill('E2E 時序截字');
  await app.getByRole('radio', { name: /^上電時序設計/ }).click();
  await app.getByRole('radio', { name: '範本' }).first().click();
  await app.locator('.af2-choices .af2-choice', { hasText: '車用顯示控制器' }).click();
  await app.getByRole('button', { name: '建立專案' }).click();
  const seq = () => page.frame({ name: 'af2-seq-frame' });
  await expect.poll(() => seq()?.evaluate(() => document.querySelectorAll('.tbl tbody .cell').length).catch(() => 0) ?? 0).toBeGreaterThan(20);
  await settle(page);
  const sq = seq();
  expect((await sq.evaluate(cutCells)).filter(c => c.startsWith('select 控制訊號'))).toEqual([]);
  const cell = sq.locator('.tbl tbody input.cell[aria-label="備註"]').first();
  await expect(cell).toHaveAttribute('title', await cell.inputValue());
  const name = sq.locator('.tbl tbody tr:not(.sub)').nth(0).locator('input.cell').first();
  await expect(name).toHaveAttribute('title', await name.inputValue());
  expect(errors).toEqual([]);
});
