// module: designs:function — AQ14 (user 2026-12-13: A): dragging a second wire between two pins that are already
// connected added an exact duplicate drawn on top of the first (nothing warned; the diagram check listed nothing; the
// exports had two wires). It is refused now and the existing wire is selected; a wire to another pin is still made.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const centre = (app, ref) => app.eval(ref => { const r = document.getElementById(ref.node).querySelector(`[data-port="${ref.port}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, ref);
const drag = async (app, a, b) => { const m = app.page.mouse; await m.move(a.x, a.y); await m.down(); await m.move(b.x, b.y - 30, { steps: 5 }); await m.move(b.x, b.y, { steps: 5 }); await m.up(); await app.page.waitForTimeout(300); };

describe('AQ14 duplicate wire', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { name: 'T', examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('a second wire between the same two pins (either direction) is refused and the existing one selected', async () => {
    const e = await app.eval(() => ({ id: model.edges[0].id, a: model.edges[0].a, b: model.edges[0].b, n: model.edges.length, steps: past.length }));
    for (const [from, to] of [[e.a, e.b], [e.b, e.a]]) {
      await drag(app, await centre(app, from), await centre(app, to));
      const r = await app.eval(() => ({ n: model.edges.length, sel: selection, notice: document.getElementById('notice').textContent, steps: past.length }));
      expect(r.n).toBe(e.n);
      expect(r.sel).toEqual({ type: 'edge', id: e.id });
      expect(r.notice).toContain('已經有線相連');
      expect(r.steps).toBe(e.steps);
    }
    expect(app.errors).toEqual([]);
  });
});
