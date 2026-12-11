// module: shell — v2-fix U13 (UI review): the wire colour row wrapped the custom colour onto a second line, and a
// selected frame showed the idle cursor icon in the panel header. One row of 9 swatches; a dashed-box icon.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject, settle } from './helpers.js';

test('one swatch row; frame header icon', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => { select({ type: 'edge', id: model.edges[0].id }); render(); });
  await settle(page);
  const row = await f.evaluate(() => { const g = [...document.querySelectorAll('#inspector .af15-swatches')].find(x => x.getClientRects().length), p = document.getElementById('inspector').getBoundingClientRect(); const rs = [...g.children].map(c => c.getBoundingClientRect()); return { n: rs.length, tops: Math.max(...rs.map(r => r.top)) - Math.min(...rs.map(r => r.top)) < 4 ? 1 : 2, inside: rs.every(r => r.right <= p.right + 0.5), min: Math.min(...rs.map(r => r.width)) }; });
  expect(row).toMatchObject({ n: 9, tops: 1, inside: true });
  expect(row.min).toBeGreaterThanOrEqual(18);
  await f.evaluate(() => { select(null); model.afFrames = model.afFrames || []; model.afFrames.push({ id: 'fr1', title: 'A', x: 0, y: 0, w: 400, h: 200, style: 'dash', color: 'blue' }); render(); commit(); window.afFrames.select('fr1'); });
  await settle(page);
  const icon = await f.evaluate(() => { const i = document.querySelector('.af2-insp-icon'); return { svg: getComputedStyle(i.querySelector('svg')).display, box: getComputedStyle(i, '::before').borderTopStyle }; });
  expect(icon).toEqual({ svg: 'none', box: 'dashed' });
  expect(errors).toEqual([]);
});

// VS7e (user decision 2026-12-11, A): in a 1024-wide window the row of 9 left 17 px swatches 21 px apart, under the
// 24 px spacing of WCAG 2.5.8; a narrow panel shows two rows (5 + 4) of 22 px swatches, 26 px apart.
test('VS7e: a narrow panel puts the 9 wire swatches in two rows, 24 px or more apart', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { start: '範本' });
  const f = engine(page);
  await f.evaluate(() => { select({ type: 'edge', id: model.edges[0].id }); render(); });
  await settle(page);
  const r = await f.evaluate(() => {
    const g = [...document.querySelectorAll('#inspector .af15-swatches')].find(x => x.checkVisibility()), p = document.getElementById('inspector').getBoundingClientRect();
    const rs = [...g.children].map(c => c.getBoundingClientRect()), tops = [...new Set(rs.map(r => Math.round(r.top)))];
    return { n: rs.length, rows: tops.length, perRow: tops.map(t => rs.filter(r => Math.round(r.top) === t).length), min: Math.min(...rs.map(r => r.width)),
      dx: rs[1].left - rs[0].left, dy: rs[5].top - rs[0].top, inside: rs.every(r => r.right <= p.right + 0.5) };
  });
  expect(r).toMatchObject({ n: 9, rows: 2, perRow: [5, 4], inside: true });
  expect(r.min).toBeGreaterThanOrEqual(22);
  expect(r.dx).toBeGreaterThanOrEqual(24);
  expect(r.dy).toBeGreaterThanOrEqual(24);
  expect(errors).toEqual([]);
});
