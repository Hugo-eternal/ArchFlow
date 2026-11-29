// module: router — v2-fix B7: an invalid manual route is treated the same with the grid on or off.
// V2.10.1 with the grid off kept every manual route as drawn (shown as an error); with the grid on it
// fell back to automatic routing unless the wire was locked.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('invalid manual routes', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  // a manual waypoint through the middle of a block the wire does not connect to
  const routeWith = (grid, locked) => app.eval(([grid, locked]) => {
    model.afGrid = { ...(model.afGrid || { version: 1, size: 10, show: true }), enabled: grid };
    const e = model.edges[0], ends = new Set([e.a.node, e.b.node]);
    const other = model.nodes.find(n => !ends.has(n.id)), s = size(other);
    const mid = { x: Math.round((other.x + s.w / 2) / 10) * 10, y: Math.round((other.y + s.h / 2) / 10) * 10 };
    e.manual = [mid];
    delete e.afGridLocked; delete e.afLocked; delete e.locked;
    if (locked) e.afLocked = true;
    render(); drawEdges();
    const r = routes.get(e.id) || fullPath(e);
    const through = (r.ps || []).some(p => p.x > other.x && p.x < other.x + s.w && p.y > other.y && p.y < other.y + s.h);
    return { valid: r.valid !== false, through };
  }, [grid, locked]);

  for (const grid of [false, true]) {
    it(`grid ${grid ? 'on' : 'off'}: an unlocked wire falls back to an automatic route that avoids the block`, async () => {
      await app.createProject('function');
      expect(await routeWith(grid, false)).toEqual({ valid: true, through: false });
    });
  }

  it('grid off: a locked wire keeps its manual route and it is reported invalid', async () => {
    await app.createProject('function');
    expect(await routeWith(false, true)).toEqual({ valid: false, through: true });
    expect(app.errors).toEqual([]);
  });
});
