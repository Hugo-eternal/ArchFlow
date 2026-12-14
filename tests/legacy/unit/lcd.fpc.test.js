// module: designs:function — v2-fix LM3 (docs/lcd-module.md §2–3): one merged FPC (one connector for all ICs: supplies
// once, LVDS per IC), LVDS 2 ports (Odd / Even) and the cascade SYNC line between ICs. Switching keeps the wires on the
// pin with the matching name.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const setup = app => app.eval(async () => {
  const v = document.getElementById('view').getBoundingClientRect();
  window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); await new Promise(r => setTimeout(r, 50));
  const n = model.nodes.find(x => x.afSym === 'lcd');
  model.nodes.push({ id: 'src', x: n.x - 420, y: n.y, w: 200, h: 200, title: '', partNumber: 'TCON', ref: 'U9', text: '', color: '#355c82', ports: [makePin('VOUT', 'r', 0.2, 'power'), makePin('LVDS1', 'r', 0.5, 'out'), makePin('LVDS2', 'r', 0.8, 'out')], showMetrics: {} });
  render(); commit();
});
// draw a wire with pointer events from the source block's port to the module's pin
const wire = (app, from, cn, pin) => app.eval(async ([from, cn, pin]) => {
  const n = model.nodes.find(x => x.afSym === 'lcd'), s = model.nodes.find(x => x.id === 'src'), p = n.ports.find(q => q.afCn === cn && q.name === pin);
  const A = document.querySelector(`#${s.id} [data-port="${s.ports[from].id}"]`), B = document.querySelector(`#${n.id} [data-port="${p.id}"]`);
  const at = el => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; }, v = document.getElementById('view');
  A.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, buttons: 1, ...at(A) }));
  v.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, buttons: 1, ...at(B) }));
  v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, button: 0, ...at(B) }));
  await new Promise(r => setTimeout(r, 100));
  return model.edges.find(e => e.a.port === p.id || e.b.port === p.id)?.id;
}, [from, cn, pin]);
// where each wire ends on the module: [connector, pin name]
const ends = app => app.eval(() => {
  const n = model.nodes.find(x => x.afSym === 'lcd');
  return Object.fromEntries(model.edges.map(e => { const r = [e.a, e.b].find(r => r.node === n.id), p = n.ports.find(q => q.id === r?.port); return [e.id, p ? ['CN' + (p.afCn + 1), p.name] : null]; }));
});
const conns = app => app.eval(() => window.afLcd.conns(model.nodes.find(x => x.afSym === 'lcd')).map(c => ['CN' + (c.i + 1), c.ics, c.pins]));
const glyph = app => app.eval(() => { const g = document.getElementById(model.nodes.find(x => x.afSym === 'lcd').id).querySelector('.af24-glyph'); return { sync: g.querySelectorAll('.lcd-sync').length, fpc: g.querySelectorAll('.lcd-fpc').length, cn: [...g.querySelectorAll('.lcd-cn-title')].map(t => t.textContent) }; });

describe('LCD module FPC, LVDS ports and cascade (LM3)', () => {
  let app, w;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function', { examples: false }); await setup(app);
    w = { vdd1: await wire(app, 0, 0, 'VDD'), lv1: await wire(app, 1, 0, 'LVDS'), lv2: await wire(app, 2, 1, 'LVDS') };
  });
  afterAll(async () => { await app?.close(); });

  it('defaults: one FPC per IC, LVDS 1 port, SYNC between the two ICs (none with one IC, none when off)', async () => {
    expect(await app.eval(() => { const a = model.nodes.find(x => x.afSym === 'lcd').afLcd; return [a.fpc, a.lvdsPorts, a.cascade, a.mpins]; })).toEqual(['each', 1, true, null]);
    expect(await glyph(app)).toEqual({ sync: 1, fpc: 0, cn: ['CN1', 'CN2'] }); // LM9: no FPC drawn
    await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd.cascade = false; window.afLcd.layout(n); render(); });
    expect((await glyph(app)).sync).toBe(0);
    await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd.cascade = true; window.afLcd.layout(n); render(); });
  });

  it('LVDS 2 ports: LVDS becomes LVDS Odd / LVDS Even (bus pins) and the wires move to Odd; back to 1 port they return', async () => {
    await app.eval(() => window.afLcd.setLvds(model.nodes.find(x => x.afSym === 'lcd'), 2));
    expect((await conns(app))[0][2]).toEqual(['VDD', 'AVDD', 'AVEE', 'VGH', 'VGL', 'LVDS Odd', 'LVDS Even']);
    expect(await app.eval(() => model.nodes.find(x => x.afSym === 'lcd').ports.filter(p => /^LVDS/.test(p.name)).every(p => p.afBus && p.type === 'in'))).toBe(true);
    let e = await ends(app); expect([e[w.vdd1], e[w.lv1], e[w.lv2]]).toEqual([['CN1', 'VDD'], ['CN1', 'LVDS Odd'], ['CN2', 'LVDS Odd']]);
    await app.eval(() => window.afLcd.setLvds(model.nodes.find(x => x.afSym === 'lcd'), 1));
    e = await ends(app); expect([e[w.vdd1], e[w.lv1], e[w.lv2]]).toEqual([['CN1', 'VDD'], ['CN1', 'LVDS'], ['CN2', 'LVDS']]);
    expect((await conns(app))[0][2]).toEqual(['VDD', 'AVDD', 'AVEE', 'VGH', 'VGL', 'LVDS']);
  });

  it('merged FPC: one connector CN1 for both ICs (supplies once, LVDS1 / LVDS2), wires follow; back to one per IC', async () => {
    const vdd2 = await wire(app, 0, 1, 'VDD');
    await app.eval(() => window.afLcd.setFpc(model.nodes.find(x => x.afSym === 'lcd'), 'merged'));
    expect(await conns(app)).toEqual([['CN1', [0, 1], ['VDD', 'AVDD', 'AVEE', 'VGH', 'VGL', 'LVDS1', 'LVDS2']]]);
    expect(await glyph(app)).toEqual({ sync: 1, fpc: 0, cn: ['CN1'] });
    let e = await ends(app);
    expect([e[w.vdd1], e[vdd2], e[w.lv1], e[w.lv2]]).toEqual([['CN1', 'VDD'], ['CN1', 'VDD'], ['CN1', 'LVDS1'], ['CN1', 'LVDS2']]);
    await app.eval(() => window.afLcd.setLvds(model.nodes.find(x => x.afSym === 'lcd'), 2));
    expect((await conns(app))[0][2].slice(5)).toEqual(['LVDS1 Odd', 'LVDS1 Even', 'LVDS2 Odd', 'LVDS2 Even']);
    e = await ends(app); expect([e[w.lv1], e[w.lv2]]).toEqual([['CN1', 'LVDS1 Odd'], ['CN1', 'LVDS2 Odd']]);
    await app.eval(() => window.afLcd.setLvds(model.nodes.find(x => x.afSym === 'lcd'), 1));
    await app.eval(() => window.afLcd.setFpc(model.nodes.find(x => x.afSym === 'lcd'), 'each'));
    e = await ends(app);
    expect([e[w.vdd1], e[vdd2], e[w.lv1], e[w.lv2]]).toEqual([['CN1', 'VDD'], ['CN1', 'VDD'], ['CN1', 'LVDS'], ['CN2', 'LVDS']]);
    expect(await app.eval(() => model.edges.length)).toBe(4);
  });

  it('the panel switches them; merged pin names are edited and saved apart from the per-IC lists', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), n = model.nodes.find(x => x.afSym === 'lcd'); select({ type: 'node', id: n.id }); await wait(250);
      const P = () => document.getElementById('inspector'), seg = l => P().querySelector(`.af24-seg[aria-label="${l}"]`), btn = (g, t) => [...g.querySelectorAll('button')].find(b => b.textContent.trim() === t);
      btn(seg('連接器配置'), '共用一個').click(); await wait(200);
      const tabs = !!P().querySelector('.af50-cntabs');
      const ta = P().querySelector('.af50-pins textarea'); ta.value = 'VDD\nAVDD\nAVEE\nVGH\nVGL\nGND\nLVDS1\nLVDS2'; ta.dispatchEvent(new Event('blur')); await wait(200);
      btn(seg('LVDS 輸入'), '2 Port（Odd／Even）').click(); await wait(200);
      const cascade = P().querySelector('.af50-cascade input'); cascade.click(); await wait(200);
      return { tabs, a: JSON.parse(JSON.stringify(n.afLcd)) };
    });
    expect(r.tabs).toBe(false);
    expect(r.a).toMatchObject({ fpc: 'merged', lvdsPorts: 2, cascade: false, mpins: ['VDD', 'AVDD', 'AVEE', 'VGH', 'VGL', 'GND', 'LVDS1 Odd', 'LVDS1 Even', 'LVDS2 Odd', 'LVDS2 Even'] });
    expect(r.a.pins[0]).toEqual(['VDD', 'AVDD', 'AVEE', 'VGH', 'VGL', 'LVDS Odd', 'LVDS Even']);
  });

  it('is saved and reopened with the FPC, LVDS and cascade settings and the wires', async () => {
    const before = { a: await app.eval(() => JSON.parse(JSON.stringify(model.nodes.find(x => x.afSym === 'lcd').afLcd))), e: await ends(app) };
    const saved = await app.eval(() => projectData());
    app.page.on('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(800);
    expect(await app.eval(() => JSON.parse(JSON.stringify(model.nodes.find(x => x.afSym === 'lcd').afLcd)))).toEqual(before.a);
    expect(await ends(app)).toEqual(before.e);
  });
});
