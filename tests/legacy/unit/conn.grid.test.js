// module: designs:function — v2-fix G1 (user report 2026-11-29): after changing the grid spacing the connector
// (CN1 in the LCD module) was drawn with its pin numbers and names 20 apart while the grid conversion had moved
// its ports 30 apart, so wires, dots and labels no longer matched. Now the connector lays its pins out on the
// grid itself (pitch 20 up to grid 10, two cells above) and draws its rows where the ports are.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('connector after a grid change (G1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  for (const g of [5, 15, 20, 40, 10]) {
    it(`grid ${g}: pins on the grid, dots, numbers and wire ends at the same rows`, async () => {
      await app.createProject('function', { examples: false });
      const r = await app.eval(async g => {
        afTpl.lcd(); await new Promise(r => setTimeout(r, 300));
        document.getElementById('ggSize').value = String(g); document.getElementById('ggPreview').click();
        await new Promise(r => setTimeout(r, 300));
        const disabled = document.getElementById('ggApply').disabled, err = document.getElementById('ggError').textContent;
        document.getElementById('ggApply').click(); await new Promise(r => setTimeout(r, 400));
        const cn = model.nodes.find(n => n.afConn), el = document.getElementById(cn.id), box = el.getBoundingClientRect(), z = camera.z;
        const v = document.getElementById('view').getBoundingClientRect();
        const rows = [...el.querySelectorAll('.af41-num')].map(s => Math.round(parseFloat(s.style.top)));
        const ports = cn.ports.filter(p => p.side === cn.ports[0].side);
        const dots = ports.map(p => { const d = el.querySelector(`[data-port="${p.id}"]`).getBoundingClientRect(); return Math.round((d.top + d.height / 2 - box.top) / z); });
        const anchors = cn.ports.map(p => { const a = anchor({ node: cn.id, port: p.id }); return { dx: Math.abs(a.x * z + camera.x + v.left - (el.querySelector(`[data-port="${p.id}"]`).getBoundingClientRect().left + el.querySelector(`[data-port="${p.id}"]`).getBoundingClientRect().width / 2)), y: a.y - cn.y }; });
        const ends = model.edges.flatMap(e => [e.a, e.b]).filter(x => x.node === cn.id).map(x => cn.ports.find(p => p.id === x.port)).filter(Boolean);
        return { applied: model.afGrid?.size, disabled, err, h: cn.h, x: cn.x, y: cn.y, w: cn.w, rows, dots, offsets: ports.map(p => p.afGridOffset), anchors, ends: ends.length };
      }, g);
      expect(r.err).toBe('');
      expect(r.applied).toBe(g);
      const pitch = g > 10 ? 2 * g : 20;
      expect(r.offsets).toEqual(r.offsets.map((_, i) => (i + 1) * pitch));
      expect(r.rows).toEqual(r.offsets);
      for (const [i, d] of r.dots.entries()) expect(Math.abs(d - r.offsets[i]), `dot ${i}`).toBeLessThanOrEqual(1);
      for (const a of r.anchors) { expect(a.dx).toBeLessThan(2); expect(a.y % g).toBe(0); }
      for (const k of ['x', 'y', 'w', 'h']) expect(r[k] % g, k).toBe(0);
      expect(r.ends).toBeGreaterThan(0);
    });
  }
});
