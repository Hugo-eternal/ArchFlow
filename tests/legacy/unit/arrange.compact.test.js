// module: designs:function — v2-fix SF9 (user 2026-12-02: "my blocks take a lot of room"): 縮小方塊間距 squeezes the
// blank between blocks (blocks covered only 35–36% of the drawing) down to what the wire names need. Blocks keep their
// order and size, never overlap, stay on the grid; wires keep their ends; routes stay valid; frames move with their
// blocks (same size) and still hold them; one undo step. CR6: a centred text box between two blocks stays between them.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const snapshot = () => ({
  nodes: model.nodes.map(n => ({ id: n.id, x: n.x, y: n.y, w: size(n).w, h: size(n).h })),
  ends: model.edges.map(e => [e.a.node, e.a.port, e.b.node, e.b.port].join('|')).sort(),
  extent: window.afArrange.extent(),
  invalid: [...routes.values()].filter(r => !r.valid).length
});

for (const locale of ['zh-Hant', 'en']) {
  describe(`compact arrangement (SF9, ${locale})`, () => {
    let app;
    beforeAll(async () => { app = await openApp({ locale }); await app.createProject('function'); });
    afterAll(async () => { await app?.close(); });

    it('spreads blocks apart, then squeezes: order, sizes, wire ends and routes kept; smaller; one undo step', async () => {
      const r = await app.eval(async snap => {
        const shot = new Function('return (' + snap + ')()');
        // spread the example out so there is blank to remove, and put a frame around the first two blocks
        for (const n of model.nodes) { n.x = n.x * 2 + 100; n.y = n.y * 2 + 100; } render(); commit();
        const [a, b] = model.nodes; (model.afFrames ||= []).push({ id: 'fr1', title: 'F', x: Math.min(a.x, b.x) - 20, y: Math.min(a.y, b.y) - 30, w: Math.max(a.x + size(a).w, b.x + size(b).w) - Math.min(a.x, b.x) + 40, h: Math.max(a.y + size(a).h, b.y + size(b).h) - Math.min(a.y, b.y) + 50 }); render(); commit();
        const before = shot(), steps = past.length, cut = window.afArrange.compact(); await new Promise(res => setTimeout(res, 100));
        const after = shot(), fr = model.afFrames.find(f => f.id === 'fr1'), [a2, b2] = [model.nodes.find(n => n.id === a.id), model.nodes.find(n => n.id === b.id)];
        const holds = [a2, b2].every(n => n.x >= fr.x && n.y >= fr.y && n.x + size(n).w <= fr.x + fr.w && n.y + size(n).h <= fr.y + fr.h);
        const overlap = after.nodes.some((p, i) => after.nodes.some((q, j) => j > i && p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h));
        const order = k => before.nodes.map(n => n.id).sort((p, q) => before.nodes.find(n => n.id === p)[k] - before.nodes.find(n => n.id === q)[k] || p.localeCompare(q)).join() === after.nodes.map(n => n.id).sort((p, q) => after.nodes.find(n => n.id === p)[k] - after.nodes.find(n => n.id === q)[k] || p.localeCompare(q)).join();
        const g = model.afGrid?.enabled ? Number(model.afGrid.size) : 10, moved = after.nodes.map((n, i) => [n.x - before.nodes[i].x, n.y - before.nodes[i].y]);
        undo(); await new Promise(res => setTimeout(res, 300));
        return { cut, steps: past.length - steps, before, after, holds, overlap, orderX: order('x'), orderY: order('y'), onGrid: moved.every(([dx, dy]) => dx % g === 0 && dy % g === 0), undone: JSON.stringify(shot().nodes) === JSON.stringify(before.nodes) };
      }, snapshot.toString());
      expect(r.cut[0] + r.cut[1]).toBeGreaterThan(0);
      expect(r.after.extent[0]).toBeLessThan(r.before.extent[0]);
      expect(r.after.extent[1]).toBeLessThan(r.before.extent[1]);
      expect(r.after.ends).toEqual(r.before.ends);
      expect(r.after.nodes.map(n => [n.w, n.h])).toEqual(r.before.nodes.map(n => [n.w, n.h]));
      expect(r.overlap).toBe(false);
      expect(r.orderX).toBe(true);
      expect(r.orderY).toBe(true);
      expect(r.onGrid).toBe(true);
      expect(r.after.invalid).toBe(0);
      expect(r.holds).toBe(true);
      expect(r.undone).toBe(true);
      expect(app.errors).toEqual([]);
    });

    it('a second run changes nothing and says so', async () => {
      const r = await app.eval(async () => { window.afArrange.compact(); const n = past.length, x = JSON.stringify(model.nodes.map(m => [m.x, m.y])); const c = window.afArrange.compact();
        return { c, same: x === JSON.stringify(model.nodes.map(m => [m.x, m.y])), steps: past.length - n }; });
      expect(r).toEqual({ c: null, same: true, steps: 0 });
    });

    // AC3: the export only exports; the 方塊大小 row of 版面與字體 offers it (it was a button in the export estimate)
    it('the slide frame panel and 版面與字體 offer it', async () => {
      const r = await app.eval(async () => { select(null); window.afSlide.set({ on: true }); await new Promise(res => setTimeout(res, 100));
        const panel = !!document.getElementById('v2fSlideArrange');
        const acts = [...document.querySelectorAll('#designDialog .af-block-size button')].map(b => b.textContent); window.afSlide.set({ on: false }); return { panel, acts }; });
      expect(r.panel).toBe(true);
      expect(r.acts).toContain(locale === 'en' ? 'Close up the spacing' : '縮小方塊間距');
    });
  });
}

describe('compact arrangement keeps a centred text box in place (CR6)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('a wide box with centred text between two blocks: the text stays between them, on the grid', async () => {
    const r = await app.eval(async () => {
      const blk = (id, x) => ({ id, x, y: 0, w: 200, h: 100, title: id, partNumber: '', ref: '', text: '', color: '#355c82', ports: [], showMetrics: {} });
      model.nodes = [blk('A', 0), blk('B', 1200)]; model.edges = []; model.texts = [{ id: 'T1', x: 300, y: 20, w: 700, text: 'Hello', align: 'center' }]; render(); commit();
      await new Promise(res => setTimeout(res, 200));
      const span = () => { const el = document.querySelector('.free-text[data-text-id="T1"]'), c = el.querySelector('.free-text-content') || el, rg = document.createRange(); rg.selectNodeContents(c);
        const v = document.getElementById('view').getBoundingClientRect(), z = camera.z || 1, q = rg.getBoundingClientRect(); return [Math.round((q.left - v.left - camera.x) / z), Math.round((q.right - v.left - camera.x) / z)]; };
      const before = span(), x0 = model.texts[0].x; window.afArrange.compact(); await new Promise(res => setTimeout(res, 200));
      const after = span(), A = model.nodes.find(n => n.id === 'A'), B = model.nodes.find(n => n.id === 'B');
      return { before, after, A: A.x + 200, B: B.x, moved: x0 - model.texts[0].x, g: model.afGrid?.enabled ? Number(model.afGrid.size) : 10 };
    });
    expect(r.B).toBeLessThan(1200);           // the blank was squeezed
    expect(r.after[0]).toBeGreaterThan(r.A);  // the text still starts after A
    expect(r.after[1]).toBeLessThan(r.B);     // and ends before B
    expect(r.moved % r.g).toBe(0);            // the box stays on the grid
    expect(app.errors).toEqual([]);
  });
});
