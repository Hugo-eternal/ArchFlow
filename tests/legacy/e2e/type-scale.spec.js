// module: shell — v2-fix U9 (UI review): text in the editor uses one size scale and secondary text is readable.
// AU7 (2026-12-02, user decision): the pin badges went from 10 to 11 px, so 10 px is no longer allowed.
// V2.12.1 had 15 sizes (10–24 px with half-pixel steps) and hint text at about 3:1 contrast on white.
// Allowed: 11, 12, 13, 14, 15, 18 (icon glyphs), 24 (diagram title); contrast ≥ 4.5:1 except
// the decorative "/" between the project and design names.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

const SCALE = ['11px', '12px', '13px', '14px', '15px', '18px', '24px'];
const probe = () => {
  const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const bg = el => { for (; el; el = el.parentElement) { const c = getComputedStyle(el).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|, 0\)$/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
  const sizes = {}, low = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!el.getClientRects().length || el.closest('#world, svg, .af2-tool-scrim') || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden') continue;
    (sizes[cs.fontSize] ||= []).push((el.className || el.tagName) + ' ' + el.textContent.trim().slice(0, 12));
    const a = lum(cs.color), b = lum(bg(el)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (ratio < 4.5 && !el.classList.contains('af2-slash')) low.push(el.className + ' "' + el.textContent.trim().slice(0, 12) + '" ' + ratio.toFixed(2));
  }
  return { sizes, low };
};

test('one type scale and readable secondary text in the editor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  for (const sel of [null, 'node', 'edge']) {
    await f.evaluate(s => { select(s === 'node' ? { type: 'node', id: model.nodes[1].id } : s === 'edge' ? { type: 'edge', id: model.edges[0].id } : null); render(); }, sel);
    await page.waitForTimeout(400);
    const r = await f.evaluate(probe);
    const off = Object.entries(r.sizes).filter(([k]) => !SCALE.includes(k)).map(([k, v]) => k + ': ' + v.slice(0, 3).join(' | '));
    expect(off, `sizes with ${sel}`).toEqual([]);
    expect(r.low, `contrast with ${sel}`).toEqual([]);
  }
  expect(errors).toEqual([]);
});
