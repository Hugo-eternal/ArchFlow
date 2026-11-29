// module: core — v2-fix N10: align and distribute the selected blocks.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const boxes = ids => ids.map(id => { const n = model.nodes.find(n => n.id === id), s = size(n); return { x: n.x, y: n.y, w: s.w, h: s.h }; });

describe('align and distribute (N10)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the panel offers 8 buttons; distribute needs three blocks', async () => {
    await app.createProject('function');
    const r = await app.eval(async () => { const [a, b] = model.nodes; window.afMulti.set([a.id, b.id], { quiet: true }); await new Promise(r => requestAnimationFrame(() => r())); return [...document.querySelectorAll('#v2fMulti [data-align]')].map(b => [b.dataset.align, b.disabled, b.getAttribute('aria-label')]); });
    expect(r.map(x => x[0])).toEqual(['left', 'hcenter', 'right', 'hdist', 'top', 'vcenter', 'bottom', 'vdist']);
    expect(r.filter(x => x[1]).map(x => x[0])).toEqual(['hdist', 'vdist']);
    expect(r[0][2]).toBe('靠左對齊');
  });

  for (const [kind, check] of [
    ['top', b => new Set(b.map(x => x.y)).size === 1],
    ['bottom', b => new Set(b.map(x => x.y + x.h)).size === 1],
    ['vcenter', b => Math.max(...b.map(x => x.y + x.h / 2)) - Math.min(...b.map(x => x.y + x.h / 2)) <= 10],
  ]) {
    it(`${kind}: the three blocks of the top row line up, one undo step`, async () => {
      await app.createProject('function');
      const r = await app.eval(async kind => {
        model.nodes[0].y -= 30; render(); commit();
        const ids = model.nodes.slice(0, 3).map(n => n.id), steps = past.length, before = JSON.stringify(model.nodes.map(n => [n.x, n.y]));
        window.afMulti.set(ids, { quiet: true });
        await new Promise(r => requestAnimationFrame(() => r()));
        document.querySelector(`#v2fMulti [data-align="${kind}"]`).click();
        return { ids, steps: past.length - steps, before, notice: document.getElementById('notice').textContent, multi: window.afMulti.ids().length };
      }, kind);
      const b = await app.eval(boxes, r.ids);
      expect(check(b)).toBe(true);
      expect(r.steps).toBe(1);
      expect(r.multi).toBe(3);
      expect(r.notice).toMatch(/^已對齊 3 個方塊/);
      await app.eval(() => undo());
      expect(await app.eval(() => JSON.stringify(model.nodes.map(n => [n.x, n.y])))).toBe(r.before);
    });
  }

  it('distribute horizontally evens the gaps; aligning into an overlap is refused', async () => {
    await app.createProject('function');
    const r = await app.eval(async () => {
      const ids = model.nodes.slice(0, 3).map(n => n.id);
      model.nodes[1].x += 40; render(); commit();
      window.afMulti.set(ids, { quiet: true });
      const ok = window.afAlign('hdist');
      return { ok, ids };
    });
    expect(r.ok).toBe(true);
    const b = (await app.eval(boxes, r.ids)).sort((p, q) => p.x - q.x);
    const g1 = b[1].x - (b[0].x + b[0].w), g2 = b[2].x - (b[1].x + b[1].w);
    expect(Math.abs(g1 - g2)).toBeLessThanOrEqual(10);
    // left-align the three blocks of the top row: they would sit on top of each other
    const refused = await app.eval(() => { const before = JSON.stringify(model.nodes.map(n => [n.x, n.y])); const ok = window.afAlign('left'); return { ok, same: JSON.stringify(model.nodes.map(n => [n.x, n.y])) === before, notice: document.getElementById('notice').textContent }; });
    expect(refused).toEqual({ ok: false, same: true, notice: '這樣對齊會讓方塊重疊，未套用；請先拉開方塊。' });
    expect(app.errors).toEqual([]);
  });
});
