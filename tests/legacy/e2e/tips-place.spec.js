// module: shell — v2-fix CQ4 (critique 2026-12-08): the first-run tips card sat at the canvas' bottom-left and covered
// the starter diagram's 電源 block (hid it completely at 1280 and 1024 px). It now takes the corner that covers no
// block, wire label or diagram text, or collapses to the 操作提示 pill when every corner would. The floating selection
// bar also keeps off the diagram's text.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

for (const [w, h] of [[1440, 900], [1280, 800], [1024, 700]]) {
  test(`tips card covers no block at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const { app, errors } = await openIndex(page);
    await createProject(page, app, { start: '入門' });
    const f = engine(page);
    await expect.poll(() => f.evaluate(() => { const c = document.querySelector('.af2-tips'); return !!c && getComputedStyle(c).opacity === '1'; })).toBe(true);
    await page.waitForTimeout(300);
    const r = await f.evaluate(() => { const c = document.querySelector('.af2-tips').getBoundingClientRect();
      return { card: { left: c.left, top: c.top, right: c.right, bottom: c.bottom }, mini: window.afTips.collapsed(), obs: window.afTipsPlace.obstacles().map(([o]) => ({ left: o.left, top: o.top, right: o.right, bottom: o.bottom })) }; });
    for (const o of r.obs) expect(overlap(r.card, o)).toBe(0);
    if (w === 1024) expect(r.mini).toBe(true); else expect(r.mini).toBe(false);
    expect(errors).toEqual([]);
  });
}

test('selection bar keeps off the diagram text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '入門' });
  const f = engine(page);
  for (const i of [0, 1, 2]) {
    await f.evaluate(i => { select({ type: 'node', id: model.nodes[i].id }); render(); }, i);
    await page.waitForTimeout(400);
    const r = await f.evaluate(() => { const b = document.querySelector('.af2-selbar').getBoundingClientRect();
      return { bar: { left: b.left, top: b.top, right: b.right, bottom: b.bottom }, text: [...document.querySelectorAll('#view .free-text')].map(e => { const g = document.createRange(); g.selectNodeContents(e); const x = g.getBoundingClientRect(); return { left: x.left, top: x.top, right: x.right, bottom: x.bottom }; }) }; });
    for (const t of r.text) expect(overlap(r.bar, t)).toBe(0);
  }
  expect(errors).toEqual([]);
});
