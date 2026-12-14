// module: designs:function — AQ1: dragging a wire segment with the grid off must keep every segment horizontal /
// vertical. The default example's 溫度 → MCU wire doubles back (the blocks are 50 apart, each exit stub is 30), and
// moving its middle segment used to leave the neighbours slanted; the slanted manual route was saved and the file
// could not be opened again ("manual" check in baseValidateDiagram).
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const orthogonal = ps => ps.slice(1).every((p, i) => Math.abs(p.x - ps[i].x) < 0.01 || Math.abs(p.y - ps[i].y) < 0.01);

describe('AQ1 segment drag (grid off)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('moveSegment adds a right-angle step where the neighbour runs along the moved segment', async () => {
    const r = await app.eval(() => moveSegment([{ x: 180, y: 40 }, { x: 210, y: 40 }, { x: 200, y: 40 }, { x: 230, y: 40 }], 1, 30));
    expect(r).toEqual([{ x: 180, y: 40 }, { x: 210, y: 40 }, { x: 210, y: 70 }, { x: 200, y: 70 }, { x: 200, y: 40 }, { x: 230, y: 40 }]);
    // an ordinary dogleg is unchanged: the neighbours are perpendicular and simply follow
    const d = await app.eval(() => moveSegment([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 100 }, { x: 100, y: 100 }], 1, 20));
    expect(d).toEqual([{ x: 0, y: 0 }, { x: 70, y: 0 }, { x: 70, y: 100 }, { x: 100, y: 100 }]);
  });

  it('dragging the middle segment of the doubling-back example wire stores an orthogonal route that opens again', async () => {
    await app.createProject('function', { name: 'T', examples: true });
    const id = await app.eval(() => {
      model.afGrid = { ...(model.afGrid || { version: 1, size: 10, show: true }), enabled: false }; render(); commit();
      const e = model.edges.find(e => simplify(routes.get(e.id).ps).length >= 4);
      select({ type: 'edge', id: e.id });
      return e.id;
    });
    const hs = await app.eval(() => [...document.querySelectorAll('rect.segment')].map(h => { const r = h.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
    expect(hs.length).toBeGreaterThanOrEqual(3);
    const h = hs[1];
    await app.page.mouse.move(h.x, h.y); await app.page.mouse.down();
    await app.page.mouse.move(h.x, h.y + 30, { steps: 5 }); await app.page.mouse.up();
    await app.page.waitForTimeout(100);
    const r = await app.eval(id => {
      const e = model.edges.find(e => e.id === id), data = projectData();
      let reopened = null;
      try { reopened = validateDiagram(data.designs[0].diagram).edges.find(x => x.id === id).manual; } catch (err) { reopened = 'throw ' + err.message; }
      return { manual: e.manual, valid: routes.get(id).valid, reopened };
    }, id);
    expect(r.manual).toBeTruthy();
    expect(orthogonal(r.manual)).toBe(true);
    expect(r.valid).toBe(true);
    expect(r.reopened).toEqual(r.manual);
  });

  it('a file that already holds a slanted manual route opens: the wire goes back to the automatic route, counted as a repair', async () => {
    const r = await app.eval(() => {
      const raw = JSON.parse(JSON.stringify(projectData().designs[0].diagram));
      raw.edges[0].manual = [{ x: 180, y: 40 }, { x: 210, y: 72 }, { x: 200, y: 72 }, { x: 230, y: 40 }];
      afRepairs = 0;
      const c = validateDiagram(raw);
      return { manual: c.edges[0].manual, repairs: afRepairs };
    });
    expect(r).toEqual({ manual: null, repairs: 1 });
  });
});
