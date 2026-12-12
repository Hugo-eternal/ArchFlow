// module: router — grid wiring (ggRoute / ggFind, engine L1516–L1528), v2-fix RT series (user 2026-12-12).
// RT1: besides the obstacle edges (one cell from a block, the minimum clearance) the router also has tracks two and
// three cells out, in the middle of the aisle between two facing blocks and one cell either side of the wires already
// drawn, so parallel wires line up next to each other instead of going round the other side of a block or round
// the frame, and wires no longer run on top of each other.
// RT2: crossing another wire costs 6 cells and running on top of one 20 (was 2), so a route that need not cross
// does not, and does not trade the crossing for an overlap.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const G = 10;
const pairs = ps => ps.slice(1).map((p, i) => [ps[i], p]);
// Independent geometry (does not reuse the engine's cuts()/clear()).
const overlap = (a, b, c, d) => {
  if (a.y === b.y && c.y === d.y && a.y === c.y) return Math.max(0, Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) - Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x)));
  if (a.x === b.x && c.x === d.x && a.x === c.x) return Math.max(0, Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)) - Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y)));
  return 0;
};
const totalOverlap = paths => paths.reduce((n, ps, i) => n + paths.slice(i + 1).reduce((m, qs) => m + pairs(ps).reduce((k, [a, b]) => k + pairs(qs).reduce((s, [c, d]) => s + overlap(a, b, c, d), 0), 0), 0), 0);
const crosses = (a, b, c, d) => {
  const h1 = a.y === b.y, h2 = c.y === d.y; if (h1 === h2) return false;
  const [H, V] = h1 ? [[a, b], [c, d]] : [[c, d], [a, b]], x = V[0].x, y = H[0].y;
  return x > Math.min(H[0].x, H[1].x) && x < Math.max(H[0].x, H[1].x) && y > Math.min(V[0].y, V[1].y) && y < Math.max(V[0].y, V[1].y);
};
const totalCrossings = paths => paths.reduce((n, ps, i) => n + paths.slice(i + 1).reduce((m, qs) => m + pairs(ps).reduce((k, [a, b]) => k + pairs(qs).filter(([c, d]) => crosses(a, b, c, d)).length, 0), 0), 0);
const cutsRect = (a, b, r) => (a.y === b.y
  ? a.y > r.t && a.y < r.b && Math.max(a.x, b.x) > r.l && Math.min(a.x, b.x) < r.r
  : a.x > r.l && a.x < r.r && Math.max(a.y, b.y) > r.t && Math.min(a.y, b.y) < r.b);

// Route a diagram through the real fullPath (grid mode) and return each edge's simplified points.
async function routeAll(app, diagram) {
  return app.eval(d => {
    const proto = model.nodes[0];
    const node = n => ({ ...JSON.parse(JSON.stringify(proto)), id: n.id, x: n.x, y: n.y, w: n.w, h: n.h, title: n.id, ref: n.id,
      ports: n.ports.map(([id, side, off]) => ({ id, name: id, side, t: off / (side === 'l' || side === 'r' ? n.h : n.w), type: 'signal', afGridOffset: off })) });
    model = { ...model, nodes: d.nodes.map(node), edges: d.edges.map(([id, an, ap, bn, bp]) => ({ id, a: { node: an, port: ap }, b: { node: bn, port: bp } })), junctions: [], texts: [], afFrames: [], afGrid: { version: 1, size: 10, show: true, enabled: true } };
    render();
    const snap = window.ArchFlowGrid.snapshot();
    return { routes: d.edges.map(([id]) => snap.routes[id]), checks: window.ArchFlowGrid.check(), boxes: model.nodes.map(n => ({ id: n.id, x: n.x, y: n.y, w: n.w, h: n.h })) };
  }, diagram);
}

describe('grid wiring tracks (RT1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('four wires around the same block stack next to it instead of going round the frame', async () => {
    // A → B with a tall block C in between; four ports on each facing side
    const side = (id, s) => [20, 40, 60, 80].map(o => [`${id}${s}${o}`, s, o]);
    const { routes, checks } = await routeAll(app, {
      nodes: [
        { id: 'A', x: 0, y: 0, w: 120, h: 100, ports: side('A', 'r') },
        { id: 'C', x: 180, y: -60, w: 120, h: 220, ports: [] },
        { id: 'B', x: 360, y: -20, w: 120, h: 100, ports: side('B', 'l') },
      ],
      edges: [20, 40, 60, 80].map((o, i) => [`w${i}`, 'A', `Ar${o}`, 'B', `Bl${o}`]),
    });
    expect(routes.every(r => r.valid), JSON.stringify(routes)).toBe(true);
    expect(checks.every(c => c.pass), JSON.stringify(checks)).toBe(true);
    const ys = routes.flatMap(r => r.ps.map(p => p.y));
    // C spans y −60…160: before RT1 the third and fourth wires went 6 cells out (y −120 and 220)
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(-60 - 3 * G);
    expect(Math.max(...ys)).toBeLessThanOrEqual(160 + 3 * G);
    expect(totalOverlap(routes.map(r => r.ps)), JSON.stringify(routes)).toBe(0);
  });

  it('keeps one cell of clearance from every block (except the stub leaving a port)', async () => {
    const side = (id, s) => [20, 40, 60, 80].map(o => [`${id}${s}${o}`, s, o]);
    const nodes = [
      { id: 'A', x: 0, y: 0, w: 120, h: 100, ports: side('A', 'r') },
      { id: 'C', x: 180, y: -60, w: 120, h: 220, ports: [] },
      { id: 'B', x: 360, y: -20, w: 120, h: 100, ports: side('B', 'l') },
    ];
    const { routes, boxes } = await routeAll(app, { nodes, edges: [20, 40, 60, 80].map((o, i) => [`w${i}`, 'A', `Ar${o}`, 'B', `Bl${o}`]) });
    const near = boxes.map(n => ({ l: n.x - G + 0.01, r: n.x + n.w + G - 0.01, t: n.y - G + 0.01, b: n.y + n.h + G - 0.01 }));
    for (const r of routes) {
      const inner = pairs(r.ps).slice(1, -1); // first and last segments are the stubs out of the ports
      for (const [a, b] of inner) for (const box of near) expect(cutsRect(a, b, box), JSON.stringify(r.ps)).toBe(false);
    }
  });

  it('wires sharing a corridor do not run on top of each other', async () => {
    // 3 × 3 blocks, 8 wires between random ports (fixed seed). Before RT1 the wires overlapped for 300 units.
    let s = 3; const rnd = n => { s = (s * 1103515245 + 12345) % 2147483648; return s % n; };
    const nodes = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const id = `N${r}${c}`, w = 200, h = 120;
      nodes.push({ id, x: c * 320 + rnd(4) * 10, y: r * 240 + rnd(4) * 10, w, h,
        ports: ['l', 'r'].flatMap(sd => [20, 40, 60, 80, 100].map(o => [`${id}${sd}${o}`, sd, o])) });
    }
    const used = new Set(), edges = [];
    while (edges.length < 8) {
      const a = nodes[rnd(9)], b = nodes[rnd(9)]; if (a === b) continue;
      const pa = a.ports[rnd(a.ports.length)][0], pb = b.ports[rnd(b.ports.length)][0];
      if (used.has(pa) || used.has(pb)) continue; used.add(pa); used.add(pb);
      edges.push([`e${edges.length}`, a.id, pa, b.id, pb]);
    }
    const { routes } = await routeAll(app, { nodes, edges });
    expect(routes.every(r => r.valid), JSON.stringify(routes)).toBe(true);
    expect(totalOverlap(routes.map(r => r.ps))).toBe(0);
  });
});

describe('grid wiring crossings (RT2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('a second wire between the same two blocks goes round instead of crossing the first', async () => {
    // both wires leave the left side of B and enter the left side of A; with RT1 alone the second crossed the first
    const left = (id, h) => Array.from({ length: h / 20 - 1 }, (_, k) => [`${id}l${(k + 1) * 20}`, 'l', (k + 1) * 20]);
    const { routes } = await routeAll(app, {
      nodes: [
        { id: 'A', x: 240, y: 120, w: 120, h: 140, ports: left('A', 140) },
        { id: 'X', x: 520, y: 440, w: 120, h: 120, ports: [] },
        { id: 'B', x: 440, y: 0, w: 120, h: 160, ports: left('B', 160) },
      ],
      edges: [['w0', 'B', 'Bl60', 'A', 'Al20'], ['w1', 'B', 'Bl140', 'A', 'Al100']],
    });
    expect(routes.every(r => r.valid), JSON.stringify(routes)).toBe(true);
    expect(totalCrossings(routes.map(r => r.ps)), JSON.stringify(routes)).toBe(0);
    expect(totalOverlap(routes.map(r => r.ps))).toBe(0);
  });

  it('the random 3 × 3 diagram keeps no overlap with the crossing cost', async () => {
    // guard against trading crossings for overlaps (with a crossing cost of 8–12 cells and the old overlap cost
    // of 2 cells, the 5 × 6 test diagrams overlapped for 100–210 units)
    let s = 3; const rnd = n => { s = (s * 1103515245 + 12345) % 2147483648; return s % n; };
    const nodes = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const id = `N${r}${c}`;
      nodes.push({ id, x: c * 320 + rnd(4) * 10, y: r * 240 + rnd(4) * 10, w: 200, h: 120, ports: ['l', 'r'].flatMap(sd => [20, 40, 60, 80, 100].map(o => [`${id}${sd}${o}`, sd, o])) });
    }
    const used = new Set(), edges = [];
    while (edges.length < 10) {
      const a = nodes[rnd(9)], b = nodes[rnd(9)]; if (a === b) continue;
      const pa = a.ports[rnd(a.ports.length)][0], pb = b.ports[rnd(b.ports.length)][0];
      if (used.has(pa) || used.has(pb)) continue; used.add(pa); used.add(pb);
      edges.push([`e${edges.length}`, a.id, pa, b.id, pb]);
    }
    const { routes } = await routeAll(app, { nodes, edges });
    expect(routes.every(r => r.valid)).toBe(true);
    expect(totalOverlap(routes.map(r => r.ps))).toBe(0);
  });
});

describe('grid wiring repair rounds (RT4)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });
  const side = (id, s) => [20, 40, 60, 80].map(o => [`${id}${s}${o}`, s, o]);
  const fourWires = {
    nodes: [
      { id: 'A', x: 0, y: 0, w: 120, h: 100, ports: side('A', 'r') },
      { id: 'C', x: 180, y: -60, w: 120, h: 220, ports: [] },
      { id: 'B', x: 360, y: -20, w: 120, h: 100, ports: side('B', 'l') },
    ],
    edges: [20, 40, 60, 80].map((o, i) => [`w${i}`, 'A', `Ar${o}`, 'B', `Bl${o}`]),
  };

  it('four wires round one block end up without crossings (RT2 alone: the second crossed the third and fourth)', async () => {
    const { routes, checks } = await routeAll(app, fourWires);
    expect(routes.every(r => r.valid), JSON.stringify(routes)).toBe(true);
    expect(checks.every(c => c.pass), JSON.stringify(checks)).toBe(true);
    expect(totalCrossings(routes.map(r => r.ps)), JSON.stringify(routes)).toBe(0);
    expect(totalOverlap(routes.map(r => r.ps))).toBe(0);
  });

  it('a redraw that moves nothing gives the same routes', async () => {
    const first = (await routeAll(app, fourWires)).routes;
    const again = await app.eval(() => { render(); const s = window.ArchFlowGrid.snapshot(); return ['w0', 'w1', 'w2', 'w3'].map(id => s.routes[id]); });
    expect(again).toEqual(first);
  });
});

describe('shared trunks and the organize preview (RT4b)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });
  // common prefix length of two routes that start at the same point
  const prefix = (a, b) => {
    let n = 0;
    for (let i = 1; i < Math.min(a.length, b.length); i++) {
      const [p, q, r] = [a[i - 1], a[i], b[i]];
      if (p.x !== b[i - 1].x || p.y !== b[i - 1].y) break;
      const da = { x: Math.sign(q.x - p.x), y: Math.sign(q.y - p.y) }, db = { x: Math.sign(r.x - p.x), y: Math.sign(r.y - p.y) };
      if (da.x !== db.x || da.y !== db.y) break;
      n += Math.min(Math.abs(q.x - p.x) + Math.abs(q.y - p.y), Math.abs(r.x - p.x) + Math.abs(r.y - p.y));
      if (q.x !== r.x || q.y !== r.y) break;
    }
    return n;
  };

  it('two wires from one pin to blocks far away share a trunk', async () => {
    const { routes } = await routeAll(app, {
      nodes: [
        { id: 'S', x: 0, y: 0, w: 120, h: 100, ports: [['Sr40', 'r', 40]] },
        { id: 'U', x: 600, y: -260, w: 120, h: 100, ports: [['Ul40', 'l', 40]] },
        { id: 'D', x: 600, y: 260, w: 120, h: 100, ports: [['Dl40', 'l', 40]] },
      ],
      edges: [['up', 'S', 'Sr40', 'U', 'Ul40'], ['down', 'S', 'Sr40', 'D', 'Dl40']],
    });
    expect(routes.every(r => r.valid), JSON.stringify(routes)).toBe(true);
    const [a, b] = routes.map(r => r.ps.filter((p, i, ps) => i === 0 || p.x !== ps[i - 1].x || p.y !== ps[i - 1].y));
    expect(prefix(a, b), JSON.stringify([a, b])).toBeGreaterThanOrEqual(300);
  });

  it('with grid wiring on, the organize preview of the whole diagram routes like the canvas', async () => {
    const side = (id, s) => [20, 40, 60, 80].map(o => [`${id}${s}${o}`, s, o]);
    const { routes } = await routeAll(app, {
      nodes: [
        { id: 'A', x: 0, y: 0, w: 120, h: 100, ports: side('A', 'r') },
        { id: 'C', x: 180, y: -60, w: 120, h: 220, ports: [] },
        { id: 'B', x: 360, y: -20, w: 120, h: 100, ports: side('B', 'l') },
      ],
      edges: [20, 40, 60, 80].map((o, i) => [`w${i}`, 'A', `Ar${o}`, 'B', `Bl${o}`]),
    });
    await app.eval(() => autoArrange());
    await app.page.waitForFunction(() => /完成/.test(document.getElementById('v4Status').textContent), null, { timeout: 30000 });
    const plan = await app.eval(() => { const p = window.ArchFlowRC4.plan(), c = p.candidates.find(x => x.kind === 'preserved'); const out = { routeChanges: c.changes.routes.length, paths: ['w0', 'w1', 'w2', 'w3'].map(id => c.paths[id]) }; document.getElementById('v4Dialog').close(); return out; });
    expect(plan.paths).toEqual(routes.map(r => r.ps.filter((p, i, ps) => i === 0 || p.x !== ps[i - 1].x || p.y !== ps[i - 1].y)));
    expect(plan.routeChanges).toBe(0); // the canvas already has these routes (labels may still be re-placed)
  });
});

describe('room around blocks (RT3)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });
  const scene = {
    nodes: [
      { id: 'A', x: 0, y: 0, w: 120, h: 100, ports: [['Ar40', 'r', 40]] },
      { id: 'M', x: 200, y: -100, w: 120, h: 300, ports: [] },
      { id: 'B', x: 400, y: 0, w: 120, h: 100, ports: [['Bl40', 'l', 40]] },
      // blocks above and below, so M's top is inside the drawing, not its outer edge
      { id: 'T', x: 200, y: -400, w: 120, h: 100, ports: [] },
      { id: 'D', x: 200, y: 400, w: 120, h: 100, ports: [] },
    ],
    edges: [['w', 'A', 'Ar40', 'B', 'Bl40']],
  };

  it('with room, a wire passing a block keeps two cells from it (it ran at the one-cell minimum)', async () => {
    const { routes, boxes } = await routeAll(app, scene);
    expect(routes[0].valid).toBe(true);
    const M = boxes.find(b => b.id === 'M'), ps = routes[0].ps;
    const over = pairs(ps).filter(([a, b]) => a.y === b.y && Math.max(a.x, b.x) > M.x && Math.min(a.x, b.x) < M.x + M.w);
    expect(over.length, JSON.stringify(ps)).toBeGreaterThan(0);
    for (const [a] of over) expect(Math.min(Math.abs(a.y - M.y), Math.abs(a.y - (M.y + M.h))), JSON.stringify(ps)).toBeGreaterThanOrEqual(2 * G);
  });

  it('on the outer edge of the drawing a wire still takes the one-cell track (keeping away would only grow the drawing)', async () => {
    const { routes, boxes } = await routeAll(app, { ...scene, nodes: scene.nodes.filter(n => n.id !== 'T' && n.id !== 'D') });
    const M = boxes.find(b => b.id === 'M'), ps = routes[0].ps;
    const over = pairs(ps).filter(([a, b]) => a.y === b.y && Math.max(a.x, b.x) > M.x && Math.min(a.x, b.x) < M.x + M.w);
    expect(over.map(([a]) => Math.min(Math.abs(a.y - M.y), Math.abs(a.y - (M.y + M.h)))), JSON.stringify(ps)).toEqual([G]);
  });
});
