// AU13 (impeccable audit 2026-11-30): on the start screen the tools panel (five cards since T1, about 210 px tall)
// covered the preview's caption at 1440 × 900 (the board kept only 200 px free). The board now keeps the panel's
// measured height free and the preview shrinks to fit above it.
import { test, expect } from '@playwright/test';
import { openIndex, engine } from './helpers.js';

for (const [w, h] of [[1440, 900], [1920, 1080], [1280, 800], [1100, 780]]) {
  test(`AU13: the preview caption is clear of the tools panel at ${w} × ${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const { errors } = await openIndex(page);
    await page.waitForTimeout(500);
    const r = await engine(page).evaluate(() => {
      const box = s => document.querySelector(s)?.getBoundingClientRect();
      const cap = box('.af2-board figcaption'), panel = box('.af2-board .af2-tools-home.is-board'), stage = box('.af2-board .af2-board-stage');
      return { cap: cap && [cap.top, cap.bottom], panel: panel && panel.height ? [panel.top, panel.bottom] : null, stage: stage && [stage.top, stage.bottom, stage.width] };
    });
    expect(r.cap).toBeTruthy();
    if (r.panel) expect(r.cap[1], JSON.stringify(r)).toBeLessThanOrEqual(r.panel[0] - 8);
    expect(r.stage[1]).toBeLessThanOrEqual(r.cap[0]);
    expect(r.stage[2]).toBeGreaterThanOrEqual(280);
    expect(errors).toEqual([]);
  });
}
