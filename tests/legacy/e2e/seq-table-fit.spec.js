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
