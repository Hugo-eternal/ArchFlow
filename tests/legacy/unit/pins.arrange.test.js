// module: designs:function — v2-fix FB5 (basic): 「依連線自動排列輸入／輸出」 orders a block's pins by the pins they
// connect to, with the grid on (the default) as well as off. Before: with the grid on the button only snapped the
// pins to the grid, so three crossing wires stayed crossed.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('arrange pins by connections (FB5)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  for (const grid of [true, false]) {
    it(`crossing wires are uncrossed (grid ${grid ? 'on' : 'off'}); one undo step`, async () => {
      const r = await app.eval(async grid => {
        const wait = ms => new Promise(res => setTimeout(res, ms)), k = grid ? 'g' : 'n';
        model.afGrid = { ...(model.afGrid || {}), enabled: grid };
        const y0 = grid ? 60 : 400;
        model.nodes.push({ id: 'src' + k, x: 60, y: y0, w: 160, h: 160, title: '', partNumber: 'SRC', ref: '', text: '', color: '#355c82', ports: ['O0', 'O1', 'O2'].map((x, i) => makePin(x, 'r', (i + 1) / 4, 'out')), showMetrics: {} });
        model.nodes.push({ id: 'dst' + k, x: 460, y: y0, w: 160, h: 160, title: '', partNumber: 'DST', ref: '', text: '', color: '#355c82', ports: ['I0', 'I1', 'I2'].map((x, i) => makePin(x, 'l', (i + 1) / 4, 'in')), showMetrics: {} });
        const s = model.nodes.find(n => n.id === 'src' + k), d = model.nodes.find(n => n.id === 'dst' + k);
        [[0, 2], [1, 1], [2, 0]].forEach(([a, b], i) => model.edges.push({ id: `e${k}${i}`, a: { node: s.id, port: s.ports[a].id }, b: { node: d.id, port: d.ports[b].id }, kind: 'signal', name: '' }));
        render(); commit();
        select({ type: 'node', id: d.id }); inspector(); await wait(100);
        const steps = past.length; document.querySelector('#inspector .af-port-arrange').click(); await wait(200);
        const n = model.nodes.find(x => x.id === d.id), at = p => Number.isFinite(p.afGridOffset) ? p.afGridOffset : p.t * n.h;
        return { order: n.ports.filter(p => p.side === 'l').sort((a, b) => at(a) - at(b)).map(p => p.name), steps: past.length - steps };
      }, grid);
      expect(r.order).toEqual(['I2', 'I1', 'I0']);
      expect(r.steps).toBe(1);
      expect(app.errors).toEqual([]);
    });
  }
});
