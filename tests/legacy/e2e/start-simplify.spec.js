// UX13 (critique 2026-12-08 S3, P3); UX20 (user 2026-12-09): tool icons back in the top bar; the 小工具 card follows the board's width; the starter example
// is preselected for the power sequence.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

test('start screen: tool icons in the top bar, readable tiles at 1024 px, starter example preselected', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const { app, errors } = await openIndex(page);
  // UX20: the top bar keeps the seven tools (FP1) as icons (same order as the card); 開啟 JSON 專案 is not cut off
  const icons = app.locator('.af2-start-top .af2-tool-entry');
  await expect(icons).toHaveCount(7);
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
  await expect(tiles).toHaveCount(7);
  // three per row (FP1: the seventh centred below), each tile wide enough for its name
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

// VS39: the top bar is grouped (language | tools | project) by two separators, and the tool icons are named in the
// app's own tooltip (data-tip, shown on hover and keyboard focus), not the browser's title; the tooltip is not cut by the bar.
test('VS39: start bar groups the tool icons and names them in the app tooltip', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const { app, errors } = await openIndex(page);
  const bar = app.locator('.af2-start-top');
  const order = await bar.evaluate(b => [...b.children].map(c => c.classList.contains('v2f-start-sep') ? '|' : c.classList.contains('af2-tool-entry') ? 'T' : c.classList.contains('af2-seg') ? 'L' : c.matches('.af2-btn') ? 'B' : null).filter(Boolean).join(''));
  expect(order).toBe('L|TTTTTTT|B');   // FP1: seven tools
  await expect(bar.locator('.v2f-start-sep').first()).toHaveAttribute('aria-hidden', 'true');
  const tools = bar.locator('.af2-tool-entry');
  for (const t of await tools.all()) {
    const name = await t.getAttribute('aria-label');
    await expect(t).toHaveAttribute('data-tip', new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + ' — .+'));
    await expect(t).not.toHaveAttribute('title', /.*/);
  }
  // the tooltip shows on keyboard focus, below the bar and not clipped by it
  await tools.nth(1).focus();
  await expect.poll(() => tools.nth(1).evaluate(t => getComputedStyle(t, '::before').opacity)).toBe('1');
  // the tip starts 8 px under the button and is about 25 px tall, past the bar's bottom edge: the bar must not clip it
  const vis = await tools.nth(1).evaluate(t => {
    const bar = t.closest('.af2-start-top'), cs = getComputedStyle(bar), tip = getComputedStyle(t, '::before');
    return { past: t.getBoundingClientRect().bottom + 8 + parseFloat(tip.height) > bar.getBoundingClientRect().bottom, overflowX: cs.overflowX, overflowY: cs.overflowY };
  });
  expect(vis).toEqual({ past: true, overflowX: 'clip', overflowY: 'visible' });
  expect(await engine(page).evaluate(() => window.afStartTop.clipped())).toEqual([]);
  expect(errors).toEqual([]);
});
