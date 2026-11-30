// module: shell — v2-fix S2: the floating selection bar does not cover blocks, wire labels or the
// selected item (V2.10.1: with a wire selected it sat on the blocks at both ends of the wire).
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

const covered = f => f.evaluate(() => {
  const bar = document.querySelector('.af2-selbar');
  if (!bar) return { bar: false };
  const r = bar.getBoundingClientRect(), v = document.getElementById('view').getBoundingClientRect();
  const hit = [...document.querySelectorAll('#blocks .block, #edges .netlabel')].filter(e => { const q = e.getBoundingClientRect(); return q.left < r.right - 1 && r.left < q.right - 1 && q.top < r.bottom - 1 && r.top < q.bottom - 1; }).map(e => e.id || e.textContent);
  return { bar: true, hit, inside: r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom };
});

test('the selection bar avoids blocks and wire labels for every wire and block, also after zooming', async ({ page }) => {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  // U2/U4: the bar also avoids the tips card; selections here are made in code, so collapse the card the way
  // the first click on the canvas does
  await f.evaluate(() => window.afTips?.collapse());
  const items = await f.evaluate(() => [...model.edges.map(e => ({ type: 'edge', id: e.id })), ...model.nodes.map(n => ({ type: 'node', id: n.id }))]);
  for (const zoom of [false, true]) {
    if (zoom) await f.evaluate(() => { camera.z *= 1.15; applyCamera(); });
    for (const sel of items) {
      await f.evaluate(s => select(s), sel);
      await expect.poll(() => covered(f).then(c => c.bar && c.hit.length === 0 && c.inside), { message: `${sel.type} ${sel.id} zoom=${zoom}`, timeout: 3000 }).toBe(true);
    }
  }
  expect(errors).toEqual([]);
});
