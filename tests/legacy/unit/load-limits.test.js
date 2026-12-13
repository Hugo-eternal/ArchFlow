// module: designs:function — AQ2: what the editor accepts must open again. Block sizes over 3000 (about 70 pins on one
// side grow a block to 3190) and coordinates of ±1,000,000 used to make baseValidateDiagram / the grid check reject the
// whole project (every design; autosave restore goes through the same path). Now sizes are capped at 20000 and
// coordinates at ±999,990 on both sides (the X / Y / W / H fields and opening a file), counted as repairs; a file that
// still fails the grid checks is snapped to the grid, or opens with grid wiring off.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ2 size and coordinate limits', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { name: 'T', examples: true }); });
  afterAll(async () => { await app?.close(); });

  const load = (edit) => app.eval(src => {
    const raw = JSON.parse(JSON.stringify(projectData().designs[0].diagram));
    (0, eval)('(' + src + ')')(raw);
    afRepairs = 0;
    try { const c = validateDiagram(raw); return { ok: true, nodes: c.nodes.map(n => ({ x: n.x, y: n.y, w: n.w, h: n.h })), grid: c.afGrid.enabled, repairs: afRepairs }; }
    catch (err) { return { ok: false, error: err.message }; }
  }, edit.toString());

  it('coordinates beyond ±999,990 are clamped, not rejected', async () => {
    const r = await load(raw => { raw.nodes[0].x = 1e6; raw.nodes[1].y = -2e6; });
    expect(r.ok).toBe(true);
    expect(r.nodes[0].x).toBe(999990);
    expect(r.nodes[1].y).toBe(-999990);
    expect(r.repairs).toBeGreaterThanOrEqual(2);
  });

  it('a block taller than 3000 keeps its height; over 20000 is capped', async () => {
    const r = await load(raw => { raw.afGrid.enabled = false; raw.nodes[0].h = 3190; raw.nodes[1].w = 25000; });
    expect(r.ok).toBe(true);
    expect(r.nodes[0].h).toBe(3190);
    expect(r.nodes[1].w).toBe(20000);
  });

  it('a grid-wired file that fails the grid checks opens (snapped, or grid off) and counts a repair', async () => {
    const r = await load(raw => { raw.afGrid.enabled = true; raw.nodes[0].x = 5; raw.nodes[0].y = 7; });
    expect(r.ok).toBe(true);
    expect(r.repairs).toBeGreaterThanOrEqual(1);
    if (r.grid) expect([r.nodes[0].x % 10, r.nodes[0].y % 10]).toEqual([0, 0]);
  });

  it('the X field clamps to ±999,990 so the value saved can be opened', async () => {
    const r = await app.eval(async () => {
      if (!model.afGrid?.enabled) { model.afGrid = { ...(model.afGrid || { version: 1, size: 10, show: true }), enabled: true }; render(); commit(); }
      const n = model.nodes[1]; select({ type: 'node', id: n.id }); await new Promise(r => setTimeout(r, 120));
      const input = document.getElementById('ggNodeX'); input.value = '5000000'; input.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => setTimeout(r, 150));
      let reopened;
      try { reopened = validateDiagram(projectData().designs[0].diagram).nodes[1].x; } catch (err) { reopened = 'throw ' + err.message; }
      return { x: n.x, reopened };
    });
    expect(r).toEqual({ x: 999990, reopened: 999990 });
  });
});
