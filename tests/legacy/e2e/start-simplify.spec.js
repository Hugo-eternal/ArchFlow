// UX13 (critique 2026-12-08 S3, P3): tools listed once; the 小工具 card follows the board's width; the starter example
// is preselected for the power sequence.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('start screen: tools once, readable tiles at 1024 px, starter example preselected', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const { app, errors } = await openIndex(page);
  await expect(app.locator('.af2-start-top .af2-tool-entry').first()).toBeHidden();
  const tiles = app.locator('.af2-tools-home.is-board .af2-tool-tile');
  await expect(tiles).toHaveCount(6);
  // three per row, each tile wide enough for its name
  const widths = await tiles.evaluateAll(ts => ts.map(t => Math.round(t.getBoundingClientRect().width)));
  for (const w of widths) expect(w).toBeGreaterThan(100);
  const clipped = await tiles.evaluateAll(ts => ts.filter(t => { const s = t.querySelector('strong'); return s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().right > t.getBoundingClientRect().right; }).length);
  expect(clipped).toBe(0);
  // power sequence: 入門 MCU 系統 is chosen, not the 12-row example
  await app.getByRole('radio', { name: /^上電時序設計/ }).click();
  await expect(app.locator('.af2-choices .af2-choice[aria-checked="true"]')).toContainText('入門 MCU 系統');
  // a choice made by hand stays
  await app.locator('.af2-choices .af2-choice', { hasText: 'FPGA' }).click();
  await app.getByRole('radio', { name: /^流程圖設計/ }).click();
  await app.getByRole('radio', { name: /^上電時序設計/ }).click();
  await expect(app.locator('.af2-choices .af2-choice[aria-checked="true"]')).toContainText('FPGA');
  expect(errors).toEqual([]);
});
