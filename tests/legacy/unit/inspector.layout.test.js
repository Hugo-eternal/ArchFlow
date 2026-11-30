// module: inspector — v2-fix N6: a row label next to colour swatches lines up with the first row of
// swatches (V2.10.1 centred it on the whole grid, so "顏色" sat beside the second row). Since U13 the swatches
// sit on one row.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('properties panel layout (N6)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the wire colour label is level with the first swatch row', async () => {
    await app.createProject('function');
    const r = await app.eval(async () => {
      select({ type: 'edge', id: model.edges[0].id });
      await new Promise(r => requestAnimationFrame(() => r()));
      const out = [];
      for (const row of document.querySelectorAll('#inspector .af15-row')) {
        const sw = row.querySelector(':scope > .af15-swatches'), label = row.querySelector(':scope > .af15-row-label');
        if (!sw || !label || !sw.children.length) continue;
        const a = label.getBoundingClientRect(), b = sw.children[0].getBoundingClientRect(), last = sw.lastElementChild.getBoundingClientRect();
        out.push({ label: label.textContent.trim(), diff: Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2), wraps: last.top > b.top });
      }
      return out;
    });
    expect(r.length).toBeGreaterThan(0);
    // U13: the 9 swatches now fit on one row (they used to wrap, which is what N6 was about); the label stays level
    expect(r.some(x => x.wraps)).toBe(false);
    for (const x of r) expect(x.diff, x.label).toBeLessThan(2);
  });
});
