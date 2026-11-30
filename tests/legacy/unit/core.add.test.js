// module: core — v2-fix B11: a new block goes to the free slot nearest the centre of the view.
// V2.10.1 already avoided overlaps but searched only to the right and below, so with the view
// centred on a block the new one landed several block widths away.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('add block placement', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  for (const grid of [true, false]) {
    it(`grid ${grid ? 'on' : 'off'}: never overlaps and lands next to the block in the middle of the view`, async () => {
      await app.createProject('function');
      const r = await app.eval(grid => {
        model.afGrid = { ...(model.afGrid || { version: 1, size: 10, show: true }), enabled: grid }; render(); commit();
        const n0 = model.nodes[1], c0 = { x: n0.x + size(n0).w / 2, y: n0.y + size(n0).h / 2 };
        focusPoint(c0);
        const out = [];
        for (let k = 0; k < 3; k++) {
          document.getElementById('add').click();
          const n = model.nodes.at(-1), s = size(n);
          const overlaps = model.nodes.filter(m => m !== n).some(m => { const t = size(m); return !(n.x + s.w <= m.x || m.x + t.w <= n.x || n.y + s.h <= m.y || m.y + t.h <= n.y); });
          out.push({ overlaps, dist: Math.hypot(n.x + s.w / 2 - c0.x, n.y + s.h / 2 - c0.y), w: s.w, h: s.h });
        }
        return out;
      }, grid);
      expect(r.every(x => !x.overlaps)).toBe(true);
      // the first new block is at most two slots away from the view centre (V2.10.1: three or more to the right)
      expect(r[0].dist).toBeLessThanOrEqual(2 * Math.hypot(r[0].w + 40, r[0].h + 40));
      expect(app.errors).toEqual([]);
    });
  }

  it('U5: a new block does not land on a text box (the template title)', async () => {
    await app.createProject('function');
    const r = await app.eval(async () => {
      model.texts = model.texts || []; const v = document.getElementById('view');
      const c = { x: (v.clientWidth / 2 - camera.x) / camera.z, y: (v.clientHeight / 2 - camera.y) / camera.z };
      model.texts.push({ id: 'tt1', text: '標題文字　標題文字　標題文字', x: c.x - 200, y: c.y - 40, w: 400, size: 22 }); render(); commit(); await new Promise(r => setTimeout(r, 100));
      const t = freeTextBounds()[0], out = [];
      for (let k = 0; k < 3; k++) { document.getElementById('add').click(); const n = model.nodes.at(-1), s = size(n); out.push(!(n.x + s.w <= t.x || t.x + t.w <= n.x || n.y + s.h <= t.y || t.y + t.h <= n.y)); }
      return out;
    });
    expect(r).toEqual([false, false, false]);
  });
});
