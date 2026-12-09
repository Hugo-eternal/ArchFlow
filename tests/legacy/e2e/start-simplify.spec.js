// UX13 (critique 2026-12-08 S3, P3); UX20 (user 2026-12-09): tool icons back in the top bar; the 小工具 card follows the board's width; the starter example
// is preselected for the power sequence.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('start screen: tool icons in the top bar, readable tiles at 1024 px, starter example preselected', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const { app, errors } = await openIndex(page);
  // UX20: the top bar keeps the six tools as icons (same order as the card); 開啟 JSON 專案 is not cut off
  const icons = app.locator('.af2-start-top .af2-tool-entry');
  await expect(icons).toHaveCount(6);
  expect(await engine(page).evaluate(() => window.afStartTop.clipped())).toEqual([]);
  for (const b of await icons.all()) {
    await expect(b.locator('span')).toBeHidden();
    const box = await b.boundingBox(); expect(box.width).toBeGreaterThanOrEqual(32); expect(box.height).toBeGreaterThanOrEqual(32);
  }
  const names = await icons.evaluateAll(bs => bs.map(b => b.getAttribute('aria-label')));
  expect(names).toEqual(await app.locator('.af2-tools-home.is-board .af2-tool-tile strong').allTextContents());
  // the icon opens the tool, as the tile does
  await app.locator('.af2-start-top .af2-tool-entry.is-toolbox').click();
  await expect(app.getByRole('dialog', { name: 'Tool Box' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(app.locator('#v2fToolboxScrim')).toBeHidden();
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
