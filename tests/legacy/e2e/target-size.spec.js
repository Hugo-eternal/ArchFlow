// AU12 (impeccable audit 2026-11-30): buttons outside the canvas are at least 24 × 24 px to click (WCAG 2.5.8),
// counting a transparent ::after that enlarges the hit area. Too small before: the selection bar's block style dots
// (18 px; U6's ::after was measured inside their 6 px border, so it added nothing), 個別設定 (52 × 17),
// 還原預設 (60 × 23) and 看全部快速鍵 (143 × 19).
import { test, expect } from '@playwright/test';
import { openIndex, createProject, engine } from './helpers.js';

const small = () => {
  const out = [];
  for (const el of document.querySelectorAll('button, [role=button], summary, a[href]')) {
    if (!el.getClientRects().length || el.closest('#world, #edges, svg') || getComputedStyle(el).visibility === 'hidden') continue;
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const a = getComputedStyle(el, '::after'), abs = a.content !== 'none' && a.position === 'absolute';
    const w = Math.max(r.width, abs ? parseFloat(a.width) : 0), h = Math.max(r.height, abs ? parseFloat(a.height) : 0);
    if (w < 23.5 || h < 23.5) out.push(`${el.className || el.tagName} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 12)}" ${Math.round(w)}×${Math.round(h)}`);
  }
  return out;
};

test('AU12: buttons outside the canvas are at least 24 px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  for (const sel of [null, 'node', 'edge']) {
    await engine(page).evaluate(s => { select(s === 'node' ? { type: 'node', id: model.nodes[1].id } : s === 'edge' ? { type: 'edge', id: model.edges[0].id } : null); render(); }, sel);
    await page.waitForTimeout(400);
    expect(await engine(page).evaluate(small), `with ${sel}`).toEqual([]);
  }
  expect(errors).toEqual([]);
});
