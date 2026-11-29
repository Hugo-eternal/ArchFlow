// module: inspector — v2-fix O4a (B12): the properties panel is complete before it is first painted.
// V2.10.1: the V2.8–V2.10 layers (L10536/L10587/L10627) and four older ones added their parts with
// setTimeout (0–500 ms), so a block panel visibly changed after it appeared (the 文字 group, the pin
// name position buttons and the free-size options popped in). Now they run once per frame before paint.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const settle = async sel => {
  const P = () => document.getElementById('inspector').innerHTML;
  select(sel);
  await new Promise(r => requestAnimationFrame(() => r()));
  const frame = P();
  await new Promise(r => setTimeout(r, 700));
  const later = P();
  select(null);
  return { frame, later, text: /af-text-group/.test(frame), free: /af-free-row/.test(frame) };
};

describe('properties panel is complete in the first frame (O4a)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  for (const type of ['function', 'power']) {
    it(`${type}: block and wire panels do not change after the first frame`, async () => {
      await app.createProject(type);
      const items = await app.eval(() => [...model.nodes.map(n => ({ type: 'node', id: n.id })), ...model.edges.map(e => ({ type: 'edge', id: e.id }))]);
      for (const sel of items) {
        const r = await app.eval(settle, sel);
        expect(r.later, `${sel.type} ${sel.id}`).toBe(r.frame);
        if (sel.type === 'node') expect([r.text, r.free]).toEqual([true, true]);
      }
    });
  }

  it('the late passes run once per frame, in their old order, and no layer defers its own changes', async () => {
    const r = await app.eval(() => ({ order: afInspectorSettle.map(s => s.at), sorted: afInspectorSettle.every((s, i, a) => !i || a[i - 1].at <= s.at),
      deferred: afInspectorLayers.filter(f => /queueMicrotask|setTimeout/.test(f.toString())).map(f => f.name) }));
    expect(r.sorted).toBe(true);
    // O4b: the old microtask passes come first (at -4…-1 = nesting depth 1…4), then the old timers (0–500 ms)
    expect(r.order[0]).toBe(-4);
    expect(r.order.filter(a => a < 0).length).toBe(7);
    // no layer defers its own panel changes any more
    expect(r.deferred).toEqual([]);
  });
});
