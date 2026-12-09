// module: shell — v2-fix U6 (UI review): the block style dots in the floating bar looked the same (near-white
// fills, 3 px hue ring) and were 18 px targets. Block dots show the preset hue as a 6 px ring; every dot has a
// light outline on the dark bar and a hit area of at least 24 px.
// AU12: the hit area is the ::after's own size; the old check (width - 2 × top) ignored that the ::after sits inside
// the 6 px ring, so it reported 28 px for what was really 18 px.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('selection bar swatches', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  for (const sel of ['node', 'edge']) {
    await f.evaluate(s => { select(s === 'node' ? { type: 'node', id: model.nodes[1].id } : { type: 'edge', id: model.edges[0].id }); render(); }, sel);
    if (sel === 'edge') await app.locator('.af2-selbar .v2f-sb-colour').click(); // CQ2: the wire dots open from one button
    await expect(app.locator('.af2-selbar .af2-sb-sw').first()).toBeVisible();
    const r = await f.evaluate(() => [...document.querySelectorAll('.af2-selbar .af2-sb-sw')].map(b => { const a = getComputedStyle(b, '::after'), r = b.getBoundingClientRect(); return { ring: parseFloat(getComputedStyle(b).borderTopWidth), hit: Math.min(Math.max(r.width, parseFloat(a.width)), Math.max(r.height, parseFloat(a.height))), outline: getComputedStyle(b).boxShadow }; }));
    expect(r.length).toBeGreaterThan(4);
    for (const x of r) { expect(x.hit).toBeGreaterThanOrEqual(24); expect(x.outline).toContain('0.6'); }
    if (sel === 'node') expect(r.every(x => x.ring === 6)).toBe(true);
  }
  expect(errors).toEqual([]);
});
