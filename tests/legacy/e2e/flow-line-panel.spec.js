// FQ40 (flowchart audit 2026-12-14): at 1024 px 「標準」 in the link panel broke over two lines, and the 線型 radio group
// had no name.
import { test, expect } from '@playwright/test';
import { openIndex, createProject } from './helpers.js';

test('the link panel at 1024 px: weights on one line each, the line style group is named', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type: '流程圖設計', start: '範本' });
  const fl = page.frame({ name: 'af2-flow-frame' });
  await expect.poll(() => fl.evaluate(() => !!window.__flow && !!window.afFlowIme).catch(() => false)).toBe(true);
  const box = await app.locator('#af2-flow-frame').boundingBox();
  const at = await fl.evaluate(() => { const p = document.querySelector('[data-edge="e1"] path:nth-child(2)') || document.querySelector('[data-edge] path:nth-child(2)'); const L = p.getTotalLength(), pt = p.getPointAtLength(L / 2), m = p.getScreenCTM(); return { id: p.closest('[data-edge]').dataset.edge, x: pt.x * m.a + m.e, y: pt.y * m.d + m.f }; });
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect.poll(() => fl.evaluate(() => window.__flow.sel().edge)).toBe(at.id);
  await expect(fl.getByRole('radiogroup', { name: '線型' })).toBeVisible();
  const heights = await fl.evaluate(() => [...document.querySelectorAll('.fl-right .fl-seg button')].map(b => [b.textContent.trim(), Math.round(b.getBoundingClientRect().height), getComputedStyle(b).whiteSpace]));
  expect(heights.every(([, , ws]) => ws === 'nowrap')).toBe(true);
  expect(new Set(heights.map(([, h]) => h)).size).toBe(1);                 // 標準 no taller than 細 and 粗
  expect(errors).toEqual([]);
});
