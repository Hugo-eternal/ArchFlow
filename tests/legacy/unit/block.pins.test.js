// module: designs:function — v2-fix BD3 (user 2026-12-03, block design): 依內容重排接腳 lays a block's ports out at a
// fixed pitch (20 px) around the centre of each side and sets the height from the text and the number of ports, instead
// of ports spread over a tall block. Ports keep their ids and order, so wires stay; one undo step; library parts are
// left alone; 調到投影片可讀 uses it for every block.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('ports laid out by content (BD3)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function', { examples: false });
    await app.eval(() => {
      const ports = ['LVDS', 'VDD', 'AVDD', 'AVEE', 'VGH', 'VGL'].map((x, i) => ({ ...makePin(x, 'l', [60, 180, 300, 350, 390, 440][i] / 520, 'in') }));
      model.nodes.push({ id: 'tall', x: 600, y: 40, w: 260, h: 520, title: 'LVDS 輸入', partNumber: 'LCD 面板', ref: '', text: '', color: '#2f7a66', ports, showMetrics: {} });
      model.nodes.push({ id: 'src', x: 100, y: 200, w: 200, h: 120, title: '', partNumber: 'PMIC', ref: '', text: '', color: '#355c82', ports: [makePin('VGH', 'r', .5, 'out')], showMetrics: {} });
      render(); commit();
      const t = model.nodes.find(n => n.id === 'tall'); model.edges.push({ id: 'w1', a: { node: 'src', port: model.nodes.find(n => n.id === 'src').ports[0].id }, b: { node: 'tall', port: t.ports[4].id }, kind: 'power', name: 'VGH' }); render(); commit();
    });
  });
  afterAll(async () => { await app?.close(); });

  it('the panel button lays the ports out at 20 px around the centre; the block gets shorter; the wire stays on VGH; one undo step', async () => {
    const r = await app.eval(async () => {
      const n = model.nodes.find(x => x.id === 'tall'); select({ type: 'node', id: n.id }); render(); await new Promise(res => setTimeout(res, 300));
      const btn = document.getElementById('v2fRepitch'), steps = past.length; btn.click(); await new Promise(res => setTimeout(res, 300));
      const offs = n.ports.map(p => Math.round(Number.isFinite(p.afGridOffset) ? p.afGridOffset : p.t * n.h)), e = model.edges.find(x => x.id === 'w1');
      const out = { h: n.h, names: n.ports.map(p => p.name), offs, steps: past.length - steps, wire: n.ports.find(p => p.id === e.b.port)?.name, invalid: [...routes.values()].filter(x => !x.valid).length };
      undo(); await new Promise(res => setTimeout(res, 300)); out.undone = model.nodes.find(x => x.id === 'tall').h; return out;
    });
    expect(r.steps).toBe(1);
    expect(r.h).toBeLessThan(520);
    expect(r.names).toEqual(['LVDS', 'VDD', 'AVDD', 'AVEE', 'VGH', 'VGL']);
    expect(r.offs.slice(1).map((v, i) => v - r.offs[i])).toEqual([20, 20, 20, 20, 20]);
    expect(Math.abs((r.offs[0] + r.offs[5]) / 2 - r.h / 2)).toBeLessThanOrEqual(10); // centred
    expect(r.wire).toBe('VGH');
    expect(r.invalid).toBe(0);
    expect(r.undone).toBe(520);
  });

  it('a second run changes nothing; library parts have no button and are left alone', async () => {
    const r = await app.eval(async () => {
      const n = model.nodes.find(x => x.id === 'tall'); window.afBlocks.repitch([n], true); const s0 = past.length; const again = window.afBlocks.repitch([n], true), steps = past.length - s0;
      const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('res', { x: v.left + 300, y: v.top + 500 }); const sym = model.nodes.find(x => x.afSym === 'res');
      select({ type: 'node', id: sym.id }); render(); await new Promise(res => setTimeout(res, 300)); const keep = JSON.stringify(sym.ports);
      const none = window.afBlocks.repitch([sym], true);
      return { again, steps, btn: !!document.getElementById('v2fRepitch'), none, same: JSON.stringify(sym.ports) === keep };
    });
    expect(r).toEqual({ again: 0, steps: 0, btn: false, none: 0, same: true });
    expect(app.errors).toEqual([]);
  });
});
