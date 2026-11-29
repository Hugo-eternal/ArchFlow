// module: designs:function — v2-fix E4: NMOS and PMOS symbols with three pins (G left, D/S top and bottom at the
// channel side). R / the turn button rotates them in 90° steps; pins follow the glyph and keep their ids (so wires
// stay attached); the angle is saved.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('MOSFET symbols (E4)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('NMOS: G left, D top, S bottom; turning walks the pins round and keeps their ids; the angle is saved', async () => {
    const r = await app.eval(async () => {
      const v = document.getElementById('view').getBoundingClientRect();
      window.afLib.insert('nmos', { x: v.left + 300, y: v.top + 250 });
      const id = model.nodes.at(-1).id, n = () => model.nodes.find(x => x.id === id), pins = () => n().ports.map(p => [p.name, p.side, Math.round(p.t * 100) / 100, p.type]);
      const ids = n().ports.map(p => p.id), steps = [pins()];
      select({ type: 'node', id }); await new Promise(r => setTimeout(r, 300));
      const btn = document.querySelector('#inspector .af24-turn')?.textContent;
      for (let i = 0; i < 4; i++) { window.afLib.rotate(); steps.push(pins()); }
      window.afLib.rotate(); window.afLib.rotate();
      const saved = JSON.parse(JSON.stringify(projectData())).designs[0].diagram.nodes.find(x => x.id === id).afRot;
      return { steps, btn, sameIds: n().ports.map(p => p.id).join() === ids.join(), saved, glyph: document.querySelector('#' + id + ' .af24-glyph g[transform^="rotate(180"]') !== null };
    });
    expect(r.steps[0]).toEqual([['G', 'l', 0.5, 'in'], ['D', 't', 0.67, 'io'], ['S', 'b', 0.67, 'io']]);
    expect(r.steps[1].map(p => p.slice(0, 2))).toEqual([['G', 't'], ['D', 'r'], ['S', 'l']]);
    expect(r.steps[2].map(p => p.slice(0, 2))).toEqual([['G', 'r'], ['D', 'b'], ['S', 't']]);
    expect(r.steps[3].map(p => p.slice(0, 2))).toEqual([['G', 'b'], ['D', 'l'], ['S', 'r']]);
    expect(r.steps[4]).toEqual(r.steps[0]);
    expect(r.btn).toBe('↻ 旋轉 90°（目前 0°）');
    expect(r.sameIds).toBe(true);
    expect(r.saved).toBe(180);
    expect(r.glyph).toBe(true);
  });

  it('PMOS: S on top, D at the bottom', async () => {
    const p = await app.eval(() => { const v = document.getElementById('view').getBoundingClientRect(); select(null); window.afLib.insert('pmos', { x: v.left + 600, y: v.top + 250 }); return model.nodes.at(-1).ports.map(p => [p.name, p.side]); });
    expect(p).toEqual([['G', 'l'], ['S', 't'], ['D', 'b']]);
  });
});
