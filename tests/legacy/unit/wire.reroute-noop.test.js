// module: designs:function — v2-fix AR15 (architecture re-audit 2026-12-16): 重新配線 on a wire that already takes the
// automatic route changed nothing but still added an undo step (and marked the project unsaved); undo then showed no change.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('reroute a wire (AR15)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('an automatic route: no step and a notice; a manual route: one step back to automatic', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const e = model.edges[0]; delete e.manual; render(); commit();
      select({ type: 'edge', id: e.id }); await wait(100);
      const p0 = past.length; document.getElementById('m2Reroute').click(); await wait(50);
      const auto = { steps: past.length - p0, notice: document.getElementById('notice').textContent };
      const ps = fullPath(e).ps; e.manual = ps.slice(1, -1).map(p => ({ ...p })); render(); commit();
      select({ type: 'edge', id: e.id }); await wait(100);
      const p1 = past.length; document.getElementById('m2Reroute').click(); await wait(50);
      return { auto, manual: { steps: past.length - p1, cleared: !model.edges.find(x => x.id === e.id).manual?.length } };
    });
    expect(r.auto.steps).toBe(0);
    expect(r.auto.notice).toMatch(/已經是自動路徑/);
    expect(r.manual).toEqual({ steps: 1, cleared: true });
    expect(app.errors).toEqual([]);
  });
});
