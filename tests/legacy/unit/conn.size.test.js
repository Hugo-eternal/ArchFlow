// module: designs:function — v2-fix CN1 (user 2026-12-02): the library connector (FPC / FFC, harness) can be made
// larger: 100 / 150 / 200 / 300% in its panel. Pitch, bar width and label text grow; pins stay on the grid (pitch
// rounded up to whole cells); wires stay on their pins; one undo step; saved; turning keeps the size.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const look = app => app.eval(() => {
  const n = model.nodes.find(x => x.afConn), el = document.getElementById(n.id), G = model.afGrid?.enabled ? Number(model.afGrid.size) : 10;
  const ys = n.ports.filter(p => p.afEnd === n.ports[0].afEnd).map(p => n.y + (p.afGridOffset ?? p.t * n.h)).sort((a, b) => a - b);
  const fs = c => parseFloat(getComputedStyle(el.querySelector('.' + c)).fontSize);
  return { scale: n.afConn.scale || 1, w: n.w, h: n.h, pitch: Math.round(ys[1] - ys[0]), onGrid: ys.every(y => Math.abs(Math.round(y) % G) < 0.01), name: fs('af41-name'), num: fs('af41-num'), title: fs('af41-title'),
    wire: model.edges.some(e => e.id === 'cw' && n.ports.some(p => p.id === e.b.port && p.afPin === 0)), x: n.x, y: n.y };
});
const size = (app, label) => app.eval(async label => { const n = model.nodes.find(x => x.afConn); select({ type: 'node', id: n.id }); await new Promise(r => setTimeout(r, 250));
  const s0 = past.length; [...document.querySelectorAll('#inspector .af41-size button')].find(b => b.textContent === label).click(); await new Promise(r => setTimeout(r, 150)); return past.length - s0; }, label);

describe('library connector size (CN1)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function', { examples: false });
    await app.eval(() => { const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('conn_fpc', { x: v.left + 500, y: v.top + 300 });
      const n = model.nodes.find(x => x.afConn), src = { id: 'src', x: n.x - 500, y: n.y, w: 200, h: 120, title: '', partNumber: 'SoC', ref: 'U1', text: '', color: '#355c82', ports: [makePin('VDD', 'r', 0.5, 'power')], showMetrics: {} };
      model.nodes.push(src); n.afConn.side = 'l'; window.afConn.layout(n); render(); commit();
      model.edges.push({ id: 'cw', a: { node: 'src', port: src.ports[0].id }, b: { node: n.id, port: n.ports.find(p => p.afPin === 0).id }, kind: 'power', name: 'VDD' }); render(); commit(); });
  });
  afterAll(async () => { await app?.close(); });

  it('100%: pitch 20, labels as before (names 11.5, numbers 10, title 12 px), on the grid', async () => {
    const r = await look(app);
    expect(r).toMatchObject({ scale: 1, pitch: 20, onGrid: true, name: 11.5, title: 12, wire: true });
    expect(r.num).toBeCloseTo(10, 0);
  });

  it('200%: pitch, bar and text double; the wire stays on pin 1; one undo step', async () => {
    const a = await look(app), steps = await size(app, '200%'), r = await look(app);
    expect(steps).toBe(1);
    expect(r).toMatchObject({ scale: 2, pitch: 40, onGrid: true, name: 23, title: 24, wire: true });
    expect(r.w).toBe(a.w * 2);
    expect(r.h).toBe(a.h * 2);
  });

  it('150% on grid 20: pitch rounded up to whole cells (60), pins on the grid', async () => {
    await app.eval(async () => { document.getElementById('ggSize').value = '20'; document.getElementById('ggPreview').click(); await new Promise(r => setTimeout(r, 300)); document.getElementById('ggApply').click(); await new Promise(r => setTimeout(r, 400)); });
    await size(app, '150%'); const r = await look(app);
    expect(r).toMatchObject({ scale: 1.5, pitch: 60, onGrid: true, wire: true });
    await app.eval(async () => { document.getElementById('ggSize').value = '10'; document.getElementById('ggPreview').click(); await new Promise(r => setTimeout(r, 300)); document.getElementById('ggApply').click(); await new Promise(r => setTimeout(r, 400)); });
  });

  it('is saved and reopened; turning keeps the size; the export draws the larger labels', async () => {
    await size(app, '300%');
    const saved = await app.eval(() => projectData());
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(900);
    const r = await look(app);
    expect(r).toMatchObject({ scale: 3, name: 34.5, wire: true });
    const turned = await app.eval(() => { const n = model.nodes.find(x => x.afConn); window.afConn.rotate(n); return [n.afConn.scale, n.afConn.rot]; });
    expect(turned).toEqual([3, 90]);
    const svg = await app.eval(() => exportSvgDocument(false).source);
    expect(svg).toMatch(/font-size="34.5(px)?"|font-size:\s*34.5px/);
    expect(app.errors).toEqual([]);
  });
});
