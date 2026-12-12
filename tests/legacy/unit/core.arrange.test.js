// module: core — automatic arrangement. In V2.10.1, autoArrange() opens the RC4 organize
// preview (#v4Dialog) for block designs (audit §4.3) and lays out the timeline for schedules.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// EX1 (templates re-laid out, smaller blocks): scrambled so that the wires have to go round blocks and re-layering clearly helps.
// RT4a: the old arrangement ([640,300],[300,300],[0,300],[300,0]) is now wired without crossings by the grid router itself
// (the layered candidate had 1), so organize rightly offered nothing; this one still gains (crossings 2 → 0, bends 8 → 2).
const SCRAMBLED = [[640, 0], [0, 300], [640, 300], [300, 0]];

// geometry snapshot taken inside the app: block boxes and routed wire points
const snapshot = app => app.eval(() => {
  drawEdges();
  return {
    blocks: model.nodes.map(n => { const s = size(n); return { id: n.id, l: n.x, t: n.y, r: n.x + s.w, b: n.y + s.h }; }),
    wires: model.edges.map(e => ({ id: e.id, ends: [e.a.node, e.b.node], ps: (routes.get(e.id)?.ps || []).map(p => ({ x: p.x, y: p.y })) })),
  };
});
const overlaps = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const cuts = (a, b, r) => (a.y === b.y
  ? a.y > r.t + 0.01 && a.y < r.b - 0.01 && Math.max(a.x, b.x) > r.l + 0.01 && Math.min(a.x, b.x) < r.r - 0.01
  : a.x > r.l + 0.01 && a.x < r.r - 0.01 && Math.max(a.y, b.y) > r.t + 0.01 && Math.min(a.y, b.y) < r.b - 0.01);
function assertValidDiagram(g) {
  for (let i = 0; i < g.blocks.length; i++) for (let j = i + 1; j < g.blocks.length; j++)
    expect(overlaps(g.blocks[i], g.blocks[j]), `${g.blocks[i].id} overlaps ${g.blocks[j].id}`).toBe(false);
  for (const w of g.wires) {
    expect(w.ps.length, w.id).toBeGreaterThan(1);
    expect(w.ps.slice(1).every((p, i) => p.x === w.ps[i].x || p.y === w.ps[i].y), `${w.id} orthogonal`).toBe(true);
    const others = g.blocks.filter(b => !w.ends.includes(b.id));
    expect(w.ps.slice(1).every((p, i) => others.every(r => !cuts(w.ps[i], p, r))), `${w.id} avoids blocks`).toBe(true);
  }
}

async function scrambledProject(app) {
  await app.createProject('function');
  await app.eval(pos => {
    // RT1: fixed ids. The organize engine breaks ties by node, port and wire id (uiRoutes / ssSource), and a new
    // project gets random ids, so the same scrambled diagram gave a different layered candidate from one project to
    // the next (40 units of overlap or none). The old routes were worse than either, so it went unnoticed.
    const ids = new Map(), rename = (id, p) => { if (!ids.has(id)) ids.set(id, p + ids.size); return ids.get(id); };
    model.nodes.forEach((n, i) => { n.id = rename(n.id, 'n'); n.ports.forEach(p => { p.id = rename(p.id, 'p'); }); n.x = pos[i][0]; n.y = pos[i][1]; });
    for (const e of model.edges) { e.id = rename(e.id, 'e'); for (const end of [e.a, e.b]) { if (end.node) end.node = ids.get(end.node); if (end.port) end.port = ids.get(end.port); } e.manual = null; }
    render(); commit();
  }, SCRAMBLED);
}
const waitDone = app => app.page.waitForFunction(() => /完成/.test(document.getElementById('v4Status').textContent), null, { timeout: 30000 });
const closeDialog = app => app.eval(() => { const d = document.getElementById('v4Dialog'); if (d.open) d.close(); });

describe('organize preview (RC4) on block designs', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('offers nothing to apply when the diagram is already tidy', async () => {
    await app.createProject('function');
    await app.eval(() => autoArrange());
    await waitDone(app);
    expect(await app.eval(() => document.getElementById('v4Apply').disabled)).toBe(true);
    await closeDialog(app);
  });

  it('routes mode keeps blocks in place, produces valid wires, and can be undone', async () => {
    await scrambledProject(app);
    // AX3: with grid wiring on, the canvas already draws the organizer's routes (RT4b) and now also moves wire names
    // off blocks, so this diagram has nothing left for routes mode. With grid wiring off the canvas uses the plain
    // router and routes mode still improves it.
    await app.eval(() => { model.afGrid.enabled = false; render(); commit(); });
    const before = await snapshot(app);
    const historyBefore = await app.eval(() => past.length);
    await app.eval(() => autoArrange());
    await waitDone(app);
    expect(await app.eval(() => document.getElementById('v4Apply').disabled)).toBe(false);
    await app.page.click('#v4Apply');
    await app.page.waitForTimeout(500);
    const after = await snapshot(app);
    expect(after.blocks).toEqual(before.blocks);
    assertValidDiagram(after);
    expect(await app.eval(() => past.length)).toBe(historyBefore + 1);
    await app.eval(() => undo());
    expect((await snapshot(app)).wires).toEqual(before.wires);
  });

  // RT5: with grid wiring off, applying 整理線路 was always cancelled (「路徑與預覽不同，已取消」): render routed the
  // wires before its later layers had sized the blocks, so a block still had its stored height, the recorded route's
  // end did not match and the wire was routed afresh. The apply step now redraws the wires before comparing.
  it('grid off: 整理線路 applies, and the canvas still shows the preview once it settles (RT5)', async () => {
    await scrambledProject(app);
    await app.eval(() => { model.afGrid.enabled = false; render(); commit(); });
    const historyBefore = await app.eval(() => past.length);
    await app.eval(() => autoArrange());
    await waitDone(app);
    await app.eval(() => { const b = [...document.querySelectorAll('#v4Choices button')].find(b => b.textContent.includes('整理線路')); b.click(); });
    await app.page.waitForTimeout(300);
    await app.eval(() => document.getElementById('v4Apply').click());
    await app.page.waitForTimeout(500);
    const r = await app.eval(() => ({ open: document.getElementById('v4Dialog').open, msg: document.getElementById('v4Message').textContent, steps: past.length,
      recorded: model.edges.filter(e => e.afRouteOnly).length,
      // every recorded wire is drawn exactly as recorded (the preview), after the canvas has settled
      same: model.edges.filter(e => e.afRouteOnly).every(e => JSON.stringify(simplify(routes.get(e.id).ps)) === JSON.stringify(e.afRouteOnly.points)) }));
    expect(r.msg).not.toContain('路徑與預覽不同');
    expect(r).toMatchObject({ open: false, steps: historyBefore + 1, same: true });
    expect(r.recorded).toBeGreaterThan(0);
    assertValidDiagram(await snapshot(app));
    await app.eval(() => undo());
    expect(await app.eval(() => model.edges.filter(e => e.afRouteOnly).length)).toBe(0);
  });

  async function layeredLayout() {
    await scrambledProject(app);
    await app.eval(() => autoArrange());
    await waitDone(app);
    await app.page.selectOption('#v4Mode', 'layout');
    await app.page.waitForTimeout(300);
    await waitDone(app);
    await app.page.getByRole('button', { name: /依連接關係分層/ }).click();
    await app.page.waitForTimeout(200);
    expect(await app.eval(() => document.getElementById('v4Apply').disabled)).toBe(false);
    await app.page.click('#v4Apply');
    await app.page.waitForTimeout(500);
    return snapshot(app);
  }

  it('layout mode ("依連接關係分層") moves blocks into a valid, non-overlapping layout', async () => {
    const g = await layeredLayout();
    expect(g.blocks.map(b => [b.l, b.t])).not.toEqual(SCRAMBLED);
    assertValidDiagram(g);
  });

  it('layout mode is deterministic', async () => {
    const a = await layeredLayout();
    const b = await layeredLayout();
    expect(b.blocks.map(x => [x.l, x.t])).toEqual(a.blocks.map(x => [x.l, x.t]));
  });

  // v2-fix D10/D11: every organize entry opens the RC4 dialog; the RC2/RC3 controls are gone
  it('all organize entry buttons open #v4Dialog', async () => {
    await app.createProject('function');
    for (const id of ['uiOpen', 'layoutBtn', 'roOpen', 'rcPortAssess']) {
      await app.eval(id => document.getElementById(id).click(), id);
      expect(await app.eval(() => document.getElementById('v4Dialog').open), id).toBe(true);
      await waitDone(app);
      await closeDialog(app);
    }
    expect(await app.eval(() => ['ssMode', 'ssPreview', 'ssScope', 'ssProposal'].filter(id => document.getElementById(id)))).toEqual([]);
  });
});

describe('schedule auto layout', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('re-laying out resets manual offsets, is deterministic and keeps task cards apart', async () => {
    const run = () => app.eval(() => {
      for (const n of model.nodes) { n.cardDx = 37; n.cardDy = -21; }
      render(); autoArrange();
      return model.nodes.map(n => ({ id: n.id, x: n.x, y: n.y, w: n.w, h: n.h, dx: n.cardDx || 0, dy: n.cardDy || 0 }));
    });
    const a = await run();
    const b = await run();
    expect(b).toEqual(a);
    expect(a.every(n => n.dx === 0 && n.dy === 0)).toBe(true);
    const box = n => ({ l: n.x, t: n.y, r: n.x + n.w, b: n.y + n.h });
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++)
      expect(overlaps(box(a[i]), box(a[j])), `${a[i].id} / ${a[j].id}`).toBe(false);
  });
});
