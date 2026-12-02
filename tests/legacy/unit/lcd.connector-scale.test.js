// module: designs:function — v2-fix LM13 (user 2026-12-02): the LCD module's connectors (IC connectors CN1… and the
// backlight module CN#・BLU) grow with the module's scale above 100% — pitch (rounded up to whole grid cells), width
// and text — and keep their 100% size below it; at 100% no text is under 10 px (pin numbers 10, pin names 11, titles
// 12). Either can be hidden (whole connector, contacts move to the glass edge, wires and pins unchanged); saved.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const setup = app => app.eval(async () => {
  const v = document.getElementById('view').getBoundingClientRect();
  window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 });
  const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd = { ...n.afLcd, bl: { ...n.afLcd.bl, type: 'direct' } }; window.afLcd.layout(n);
  // a source block to wire from, far to the left
  const src = { id: 'src', x: n.x - 700, y: n.y, w: 200, h: 160, title: '', partNumber: 'PMIC', ref: 'U9', text: '', color: '#355c82', ports: [makePin('VOUT', 'r', 0.5, 'power')], showMetrics: {} };
  model.nodes.push(src); render(); commit();
  const p = n.ports.find(q => q.afCn === 0 && q.name === 'VDD');
  model.edges.push({ id: 'w1', a: { node: 'src', port: src.ports[0].id }, b: { node: n.id, port: p.id }, kind: 'power', name: 'VDD' }); render(); commit();
  return n.id;
});
const look = app => app.eval(() => {
  const n = model.nodes.find(x => x.afSym === 'lcd'), el = document.getElementById(n.id), G = model.afGrid?.enabled ? Number(model.afGrid.size) : 10;
  const px = c => [...el.querySelectorAll('.' + c)].map(t => +t.getAttribute('font-size'));
  const at = p => p.side === 'l' || p.side === 'r' ? n.y + p.t * n.h : n.x + p.t * n.w;
  const ic = n.ports.filter(p => p.afCn === 0).map(at), blu = n.ports.filter(p => p.afCn === 9).map(at);
  return { w: n.w, h: n.h, ports: n.ports.length, wire: model.edges.some(e => e.id === 'w1' && n.ports.some(p => p.id === e.b.port && p.name === 'VDD')),
    pin: px('lcd-pin'), no: px('lcd-pin-no'), title: px('lcd-cn-title'), sum: px('lcd-blu-sum'), cn: el.querySelectorAll('.lcd-cn').length, module: el.querySelectorAll('.lcd-blu-module').length,
    pitch: Math.round(ic[1] - ic[0]), bluPitch: Math.round(blu[1] - blu[0]), onGrid: [...ic, ...blu].every(v => Math.abs(Math.round(v) % G) < 0.01 || Math.abs(Math.round(v) % G - G) < 0.01), a: { cnHide: n.afLcd.cnHide, bl: n.afLcd.bl.cnHide } };
});
const set = (app, patch, bl) => app.eval(([patch, bl]) => { const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd = { ...n.afLcd, ...patch, bl: { ...n.afLcd.bl, ...(bl || {}) } }; window.afLcd.layout(n); render(); commit(); }, [patch, bl]);

describe('LCD module connectors scale and can be hidden (LM13)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); await setup(app); });
  afterAll(async () => { await app?.close(); });

  it('100%: no text under 10 px (pins 11, numbers 10, titles 12, summary 10); pitch 20 on the grid', async () => {
    const r = await look(app);
    expect(Math.min(...r.pin)).toBe(11);
    expect(Math.min(...r.no)).toBe(10);
    expect(Math.min(...r.title)).toBe(12);
    expect(Math.min(...r.sum)).toBe(10);
    expect(r.pitch).toBe(20);
    expect(r.onGrid).toBe(true);
    expect(r.wire).toBe(true);
  });

  it('200%: text, pitch and connector width double; contacts stay on the grid; the wire stays on VDD', async () => {
    const a = await look(app); await set(app, { scale: 2 }); const r = await look(app);
    expect(Math.min(...r.pin)).toBe(22);
    expect(Math.min(...r.title)).toBe(24);
    expect(r.pitch).toBe(40);
    expect(r.bluPitch).toBe(40);
    expect(r.onGrid).toBe(true);
    expect(r.wire).toBe(true);
    expect(r.ports).toBe(a.ports);
    expect(r.w).toBeGreaterThan(a.w * 1.8);
  });

  it('150% on grid 20: the pitch is rounded up to whole cells (60), contacts on the grid', async () => {
    const grid = g => app.eval(async g => { document.getElementById('ggSize').value = String(g); document.getElementById('ggPreview').click(); await new Promise(r => setTimeout(r, 300)); document.getElementById('ggApply').click(); await new Promise(r => setTimeout(r, 400)); }, g);
    await grid(20); await set(app, { scale: 1.5 }); const r = await look(app);
    expect(r.pitch).toBe(60);
    expect(r.onGrid).toBe(true);
    await grid(10);
  });

  it('below 100% the connectors keep their 100% size', async () => {
    await set(app, { scale: 0.75 }); const r = await look(app);
    expect(Math.min(...r.pin)).toBe(11);
    expect(r.pitch).toBe(20);
  });

  it('hidden (LM13d): no connector or backlight module and no external pins; the wire on them goes (said, undo brings it back); pin lists kept; saved', async () => {
    await set(app, { scale: 1 }); const a = await look(app);
    const steps = await app.eval(async () => { const n = model.nodes.find(x => x.afSym === 'lcd'); select({ type: 'node', id: n.id }); await new Promise(r => setTimeout(r, 250));
      const s0 = past.length; document.querySelector('#inspector .af50-cnshow input').click(); await new Promise(r => setTimeout(r, 150));
      const note = document.getElementById('notice').textContent;
      const s1 = past.length; document.querySelector('#inspector .af50-blushow input').click(); await new Promise(r => setTimeout(r, 150)); return [s1 - s0, past.length - s1, note]; });
    const r = await look(app);
    expect(steps.slice(0, 2)).toEqual([1, 1]);
    expect(steps[2]).toMatch(/1 條接在已移除腳位上的線已刪除/);
    expect(r.a).toEqual({ cnHide: true, bl: true });
    expect(r.cn).toBe(0);
    expect(r.module).toBe(0);
    expect(r.pin).toEqual([]);
    expect(r.ports).toBe(0);
    expect(r.wire).toBe(false);
    expect(r.w).toBeLessThan(a.w);
    const pins = await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); return [n.afLcd.pins[0].length, window.afLcd.bluPins(n).length]; });
    expect(pins).toEqual([6, 3]);
    const saved = await app.eval(() => projectData());
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(900);
    const b = await look(app);
    expect(b.a).toEqual({ cnHide: true, bl: true });
    expect(b.ports).toBe(0);
    const svg = await app.eval(() => exportSvgDocument(false).source);
    expect(svg).not.toContain('lcd-cn"');
    expect(svg).not.toContain('lcd-stub');
    // shown again: the pins come back from the kept lists
    await set(app, { cnHide: false }, { cnHide: false }); const c = await look(app);
    expect(c.ports).toBe(a.ports);
    expect(app.errors).toEqual([]);
  });

  it('hiding with a wire, then undo: the wire is back on VDD', async () => {
    await app.eval(async () => { const n = model.nodes.find(x => x.afSym === 'lcd'), p = n.ports.find(q => q.afCn === 0 && q.name === 'VDD');
      model.edges.push({ id: 'w1', a: { node: 'src', port: model.nodes.find(x => x.id === 'src').ports[0].id }, b: { node: n.id, port: p.id }, kind: 'power', name: 'VDD' }); render(); commit();
      select({ type: 'node', id: n.id }); await new Promise(r => setTimeout(r, 250)); document.querySelector('#inspector .af50-cnshow input').click(); await new Promise(r => setTimeout(r, 150)); undo(); await new Promise(r => setTimeout(r, 300)); });
    const r = await look(app);
    expect(r.wire).toBe(true);
    expect(r.a.cnHide).toBe(false);
  });
});
