// module: shell — v2-fix U13 (UI review): the wire colour row wrapped the custom colour onto a second line, and a
// selected frame showed the idle cursor icon in the panel header. One row of 9 swatches; a dashed-box icon.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

test('one swatch row; frame header icon', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => { select({ type: 'edge', id: model.edges[0].id }); render(); });
  await page.waitForTimeout(400);
  const row = await f.evaluate(() => { const g = [...document.querySelectorAll('#inspector .af15-swatches')].find(x => x.getClientRects().length), p = document.getElementById('inspector').getBoundingClientRect(); const rs = [...g.children].map(c => c.getBoundingClientRect()); return { n: rs.length, tops: Math.max(...rs.map(r => r.top)) - Math.min(...rs.map(r => r.top)) < 4 ? 1 : 2, inside: rs.every(r => r.right <= p.right + 0.5), min: Math.min(...rs.map(r => r.width)) }; });
  expect(row).toMatchObject({ n: 9, tops: 1, inside: true });
  expect(row.min).toBeGreaterThanOrEqual(18);
  await f.evaluate(() => { select(null); model.afFrames = model.afFrames || []; model.afFrames.push({ id: 'fr1', title: 'A', x: 0, y: 0, w: 400, h: 200, style: 'dash', color: 'blue' }); render(); commit(); window.afFrames.select('fr1'); });
  await page.waitForTimeout(300);
  const icon = await f.evaluate(() => { const i = document.querySelector('.af2-insp-icon'); return { svg: getComputedStyle(i.querySelector('svg')).display, box: getComputedStyle(i, '::before').borderTopStyle }; });
  expect(icon).toEqual({ svg: 'none', box: 'dashed' });
  expect(errors).toEqual([]);
});
