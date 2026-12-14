// module: designs:function — v2-fix LM9b (user 2026-12-02): the LCD module's connectors and backlight module can be
// dragged along their edge (default: aligned with the ICs); the pins and wires follow, boxes never overlap, one undo
// step per drag, "align with the ICs" puts them back, and the offsets are saved.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const drag = (app, key, dy, dx = 0) => app.eval(async ([key, dy, dx]) => {
  const n = model.nodes.find(x => x.afSym === 'lcd'), b = window.afLcd.boxes(n).find(x => x.key === key), el = document.getElementById(n.id);
  const v = document.getElementById('view').getBoundingClientRect(), cx = v.left + camera.x + (n.x + b.x + b.w / 2) * camera.z, cy = v.top + camera.y + (n.y + b.y + b.h / 2) * camera.z;
  const ev = (t, x, y) => (t === 'pointerdown' ? (document.elementFromPoint(x, y) || el) : window).dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1, pointerId: 1 }));
  ev('pointerdown', cx, cy); for (let i = 1; i <= 4; i++) { ev('pointermove', cx + dx * camera.z * i / 4, cy + dy * camera.z * i / 4); await new Promise(r => setTimeout(r, 30)); } ev('pointerup', cx + dx * camera.z, cy + dy * camera.z);
  await new Promise(r => setTimeout(r, 120));
}, [key, dy, dx]);
const state = app => app.eval(() => {
  const n = model.nodes.find(x => x.afSym === 'lcd'), at = p => Math.round(p.side === 'l' || p.side === 'r' ? n.y + p.t * n.h : n.x + p.t * n.w);
  return { off: { ...n.afLcd.cnOff }, boxes: window.afLcd.boxes(n).map(b => [b.key, Math.round(n.y + b.y), Math.round(n.y + b.y + b.h), Math.round(n.x + b.x)]), pins: Object.fromEntries([0, 1, 9].map(cn => [cn, n.ports.filter(p => p.afCn === cn).map(at)])), edges: model.edges.length, steps: past.length };
});

describe('LCD module: drag the connectors and the backlight module (LM9b)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function', { examples: false });
    await app.eval(async () => {
      const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); await new Promise(r => setTimeout(r, 50));
      const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd.bl = { ...n.afLcd.bl, type: 'direct' }; window.afLcd.layout(n);
      const src = { id: 'src', x: n.x - 400, y: n.y, w: 200, h: 120, title: '', partNumber: 'PMIC', ref: 'U9', text: '', color: '#355c82', ports: [makePin('VOUT', 'r', 0.5, 'power')], showMetrics: {} };
      model.nodes.push(src); model.edges.push({ id: 'w1', a: { node: 'src', port: src.ports[0].id }, b: { node: n.id, port: n.ports.find(p => p.afCn === 1 && p.name === 'VDD').id }, name: '', kind: 'power', arrow: false, manual: null, voltage: '', current: '' });
      render(); commit(); select({ type: 'node', id: n.id });
    });
  });
  afterAll(async () => { await app?.close(); });

  it('dragging CN2 down moves its box and pins (CN1 stays), keeps its wire, one undo step', async () => {
    const s0 = await state(app); await drag(app, 'cn1', 60);
    const s1 = await state(app);
    expect(s1.off).toEqual({ cn1: 60 });
    expect(s1.pins[1].map((y, i) => y - s0.pins[1][i])).toEqual(Array(6).fill(60));
    expect(s1.pins[0]).toEqual(s0.pins[0]);
    expect([s1.edges, s1.steps - s0.steps]).toEqual([1, 1]);
    await app.eval(() => undo()); expect((await state(app)).off).toEqual({});
    await app.eval(() => redo()); expect((await state(app)).off).toEqual({ cn1: 60 });
  });

  it('a box dragged into its neighbour stops at it; the backlight module drags along its edge', async () => {
    await drag(app, 'cn0', 400);
    const s = await state(app), [c0, c1] = s.boxes.filter(b => b[0].startsWith('cn'));
    expect(c1[1]).toBeGreaterThanOrEqual(c0[2]);
    const x0 = s.boxes.find(b => b[0] === 'blu0')[3]; await drag(app, 'blu0', 0, 80);
    const s2 = await state(app); expect(s2.boxes.find(b => b[0] === 'blu0')[3] - x0).toBe(80); expect(s2.off.blu0).toBe(80);
  });

  it('LM12b: the backlight module can be dragged to another edge (any but the IC edge); its pins follow', async () => {
    const r = await app.eval(async () => {
      const n = model.nodes.find(x => x.afSym === 'lcd'), b = window.afLcd.boxes(n).find(x => x.key === 'blu0'), z = window.afLcd.geom(n), v = document.getElementById('view').getBoundingClientRect();
      const C = (wx, wy) => [v.left + camera.x + wx * camera.z, v.top + camera.y + wy * camera.z], [sx, sy] = C(n.x + b.x + b.w / 2, n.y + b.y + b.h / 2), [tx, ty] = C(n.x + z.panel.x + z.panel.w + 120, n.y + z.panel.y + z.panel.h / 2);
      const ev = (t, x, y) => (t === 'pointerdown' ? (document.elementFromPoint(x, y)?.closest('#blocks .block') ? document.elementFromPoint(x, y) : document.getElementById(n.id).querySelector('.head')) : window).dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1, pointerId: 1 }));
      ev('pointerdown', sx, sy); for (let i = 1; i <= 5; i++) { ev('pointermove', sx + (tx - sx) * i / 5, sy + (ty - sy) * i / 5); await new Promise(r => setTimeout(r, 30)); } ev('pointerup', tx, ty); await new Promise(r => setTimeout(r, 150));
      const m = model.nodes.find(x => x.afSym === 'lcd'); return { rel: m.afLcd.bl.rel, sides: [...new Set(m.ports.filter(p => p.afCn === 9).map(p => p.side))], ic: [...new Set(m.ports.filter(p => p.afCn < 9).map(p => p.side))] };
    });
    expect(r).toEqual({ rel: 2, sides: ['r'], ic: ['l'] });
    await app.eval(() => undo());
  });

  it('"align with the ICs" puts them all back; the offsets are saved and reopened', async () => {
    const saved = await app.eval(() => projectData());
    app.page.on('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(800);
    const s = await state(app); expect(Object.keys(s.off).sort()).toEqual(['blu0', 'cn0', 'cn1']); expect(s.edges).toBe(1);
    await app.eval(async () => { select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); await new Promise(r => setTimeout(r, 250)); document.querySelector('#inspector .af50-realign').click(); });
    expect((await state(app)).off).toEqual({});
  });
});

describe('LCD module: connector names (LM9d)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function', { examples: false });
    await app.eval(async () => { const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); await new Promise(r => setTimeout(r, 50)); const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd.bl = { ...n.afLcd.bl, type: 'edge' }; window.afLcd.layout(n); render(); commit(); });
  });
  afterAll(async () => { await app?.close(); });
  const titles = () => app.eval(() => [...document.getElementById(model.nodes.find(x => x.afSym === 'lcd').id).querySelectorAll('.lcd-cn-title')].map(t => t.textContent));
  const rename = (group, v) => app.eval(async ([group, v]) => { const wait = ms => new Promise(r => setTimeout(r, ms)); select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); await wait(250);
    const i = document.querySelector(`#inspector [data-lcd-group="${group}"] .af50-cn-name input`); i.value = v; i.dispatchEvent(new Event('blur')); await wait(150); }, [group, v]);

  it('the IC connector on the tab and the backlight module are renamed; empty goes back to CN#', async () => {
    expect(await titles()).toEqual(['CN1', 'CN2', 'CN3・BLU']);
    await rename('fpc', 'TDDI1_CN'); await rename('bl', 'J9');
    expect(await titles()).toEqual(['TDDI1_CN', 'CN2', 'J9・BLU']);
    expect(await app.eval(() => [...document.querySelectorAll('#inspector .af50-cntabs button')].map(b => b.textContent))).toEqual(['TDDI1_CN', 'CN2']);
    expect(await app.eval(() => model.nodes.find(x => x.afSym === 'lcd').afLcd.cnNames)).toEqual({ cn0: 'TDDI1_CN', blu0: 'J9' });
    await rename('fpc', ''); expect((await titles())[0]).toBe('CN1');
  });
});
