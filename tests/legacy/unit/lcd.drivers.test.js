// module: designs:function — v2-fix LM2 (docs/lcd-module.md §2–3): the LCD module's driver ICs (1–3, default 2, on the
// glass edge, names "TDDI 1"… or edited), one FPC and connector per IC, default pins VDD AVDD AVEE VGH VGL (power) and
// LVDS (bus input), no GND. Wires end on the connector pins (the node's ports, on the grid); renaming or reordering pins
// keeps the wires by name; removed pins / connectors take their wires; connectors never overlap.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// a module plus a plain block on its left with two pins (a power output and a signal output) for wiring
const setup = app => app.eval(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), v = document.getElementById('view').getBoundingClientRect();
  window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); await wait(50);
  const n = model.nodes.find(x => x.afSym === 'lcd');
  const src = { id: 'src', x: n.x - 400, y: n.y, w: 200, h: 160, title: '', partNumber: 'PMIC', ref: 'U9', text: '', color: '#355c82', ports: [makePin('VOUT', 'r', 0.3, 'power'), makePin('LVDS', 'r', 0.7, 'out')], showMetrics: {} };
  model.nodes.push(src); render(); commit(); return n.id;
});
// draw a wire with pointer events, as a user does, from the source block's port to the module's pin
const wire = (app, from, cn, pin) => app.eval(async ([from, cn, pin]) => {
  const n = model.nodes.find(x => x.afSym === 'lcd'), s = model.nodes.find(x => x.id === 'src'), p = n.ports.find(q => q.afCn === cn && q.name === pin);
  const A = document.querySelector(`#${s.id} [data-port="${s.ports[from].id}"]`), B = document.querySelector(`#${n.id} [data-port="${p.id}"]`);
  const at = el => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; }, v = document.getElementById('view');
  A.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, buttons: 1, ...at(A) }));
  v.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, buttons: 1, ...at(B) }));
  v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, button: 0, ...at(B) }));
  await new Promise(r => setTimeout(r, 100));
  const e = model.edges.find(e => e.b.port === p.id || e.a.port === p.id); return [e?.id, e?.kind, p.id];
}, [from, cn, pin]);
const state = app => app.eval(() => {
  const n = model.nodes.find(x => x.afSym === 'lcd'), z = window.afLcd.geom(n);
  return { a: JSON.parse(JSON.stringify(n.afLcd)), w: n.w, h: n.h, x: n.x, y: n.y, ports: n.ports.map(p => ({ id: p.id, name: p.name, side: p.side, t: p.t, type: p.type, bus: !!p.afBus, cn: p.afCn, pin: p.afPin, at: p.side === 'l' || p.side === 'r' ? n.y + p.t * n.h : n.x + p.t * n.w })), cns: z.drivers.cns.map(c => [c.top, c.top + c.H]), edges: model.edges.map(e => ({ id: e.id, kind: e.kind, a: e.a.port, b: e.b.port })), notice: document.getElementById('notice').textContent };
});
const panel = (app, fn, ...args) => app.eval(async ([src, args]) => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), n = model.nodes.find(x => x.afSym === 'lcd'); select({ type: 'node', id: n.id }); await wait(250);
  const P = document.getElementById('inspector'), btn = (t, scope = P) => [...scope.querySelectorAll('button')].find(b => b.textContent.trim() === t);
  const out = await (0, eval)('(' + src + ')')({ P, btn, wait, n }, ...args); await wait(150); return out;
}, [fn.toString(), args]);

describe('LCD module driver ICs and connectors (LM2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); await setup(app); });
  afterAll(async () => { await app?.close(); });

  it('defaults: two ICs on the left glass edge, CN1 and CN2 with VDD AVDD AVEE VGH VGL LVDS on the outer edge, on the grid', async () => {
    const s = await state(app);
    expect(s.a).toMatchObject({ ics: 2, icBase: 'TDDI', icNames: ['', '', ''], side: 'l' });
    expect(s.a.only).toBeUndefined(); // LM8f: no "wired pins only"
    expect(s.ports.map(p => [p.cn, p.name, p.type, p.bus])).toEqual([0, 1].flatMap(cn => [['VDD', 'power'], ['AVDD', 'power'], ['AVEE', 'power'], ['VGH', 'power'], ['VGL', 'power'], ['LVDS', 'in']].map(([nm, t]) => [cn, nm, t, nm === 'LVDS'])));
    expect(new Set(s.ports.map(p => p.side))).toEqual(new Set(['l']));
    for (const p of s.ports) expect(Math.round(p.at) % 10, p.name).toBe(0);
    for (let i = 1; i < 6; i++) expect(s.ports[i].at - s.ports[i - 1].at).toBe(20);
    expect(s.cns[1][0]).toBeGreaterThanOrEqual(s.cns[0][1]);
    const names = await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); const g = document.getElementById(n.id).querySelector('.af24-glyph'); return { ic: [...g.querySelectorAll('.lcd-ic-name')].map(t => t.textContent), cn: [...g.querySelectorAll('.lcd-cn-title')].map(t => t.textContent), fpc: g.querySelectorAll('.lcd-fpc').length }; });
    expect(names).toEqual({ ic: ['TDDI 1', 'TDDI 2'], cn: ['CN1', 'CN2'], fpc: 2 });
  });

  it('the connectors are centred on their ICs; when they do not fit, the offset is shared evenly (user 2026-12-02)', async () => {
    const r = await app.eval(() => {
      const n = model.nodes.find(x => x.afSym === 'lcd'), out = [];
      for (const side of ['l', 'b']) { n.afLcd.side = side; window.afLcd.layout(n); const z = window.afLcd.geom(n), D = z.drivers;
        out.push(D.cns.map(c => c.top + (c.rows.vis.length + 3) / 2 * D.P - D.ics[c.i].c)); }
      n.afLcd.side = 'l'; window.afLcd.layout(n); render(); return out;
    });
    for (const devs of r) { expect(Math.abs(devs.reduce((a, b) => a + b, 0))).toBeLessThanOrEqual(10); expect(Math.max(...devs.map(Math.abs))).toBeLessThanOrEqual(Math.max(10, ...devs.map(Math.abs))); }
    expect(r[0].every(d => Math.abs(d) <= 10)).toBe(true); // the portrait left edge has room: each one on its IC
  });

  it('a wire to a supply pin is a power wire, to LVDS a bus; renaming and reordering pins keeps the wires by name', async () => {
    const [, k1, vdd] = await wire(app, 0, 0, 'VDD'), [, k2, lvds] = await wire(app, 1, 0, 'LVDS');
    expect([k1, k2]).toEqual(['power', 'bus']);
    // add GND first, rename AVEE → VNEG, drop VGL
    await panel(app, async ({ P }) => { const ta = P.querySelector('.af50-pins textarea'); ta.value = 'GND\nVDD\nAVDD\nVNEG\nVGH\nLVDS'; ta.dispatchEvent(new Event('blur')); });
    const s = await state(app), cn1 = s.ports.filter(p => p.cn === 0);
    expect(cn1.map(p => [p.name, p.type])).toEqual([['GND', 'gnd'], ['VDD', 'power'], ['AVDD', 'power'], ['VNEG', 'io'], ['VGH', 'power'], ['LVDS', 'in']]);
    expect(cn1.find(p => p.name === 'VDD').id).toBe(vdd);
    expect(cn1.find(p => p.name === 'LVDS').id).toBe(lvds);
    expect(s.edges.flatMap(e => [e.a, e.b]).filter(x => x === vdd || x === lvds).sort()).toEqual([vdd, lvds].sort());
  });

  it('IC count, type and names; fewer ICs remove the wires on the removed connector (with a message)', async () => {
    await wire(app, 0, 1, 'VDD');
    await panel(app, async ({ P, btn }) => { btn('3', P.querySelector('.af24-seg[aria-label="數量"]')).click(); });
    let s = await state(app); expect(s.ports.filter(p => p.cn === 2).length).toBe(6); expect(s.edges.length).toBe(3);
    await panel(app, async ({ btn }) => { btn('Source IC').click(); });
    await panel(app, async ({ P }) => { const i = P.querySelectorAll('.af50-icname input')[1]; i.value = 'Gate L'; i.dispatchEvent(new Event('blur')); });
    const names = await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); return [0, 1, 2].map(i => window.afLcd.icName(n, i)); });
    expect(names).toEqual(['Source IC 1', 'Gate L', 'Source IC 3']);
    await panel(app, async ({ P, btn }) => { btn('1', P.querySelector('.af24-seg[aria-label="數量"]')).click(); });
    s = await state(app);
    expect(new Set(s.ports.map(p => p.cn))).toEqual(new Set([0]));
    expect(s.edges.length).toBe(2);
    expect(s.notice).toMatch(/1 條接在已移除腳位上的線已刪除/);
    expect(await app.eval(() => window.afLcd.icName(model.nodes.find(x => x.afSym === 'lcd'), 0))).toBe('Source IC');
  });

  it('moving the ICs to another edge or turning the module keeps the wires; ports follow the side', async () => {
    const ids = (await state(app)).edges.map(e => e.id).sort();
    await panel(app, async ({ btn }) => { btn('上').click(); });
    let s = await state(app); expect(new Set(s.ports.map(p => p.side))).toEqual(new Set(['t'])); expect(s.edges.map(e => e.id).sort()).toEqual(ids);
    await app.eval(() => { select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); window.afLib.rotate(); });
    s = await state(app); expect(s.a.side).toBe('r'); expect(new Set(s.ports.map(p => p.side))).toEqual(new Set(['r'])); expect(s.edges.length).toBe(2);
    for (const p of s.ports) expect(Math.round(p.at) % 10, p.name).toBe(0);
  });

  it('many pins: three connectors of 30 pins stay apart and the module grows to hold them', async () => {
    const r = await app.eval(() => {
      const n = model.nodes.find(x => x.afSym === 'lcd'), pins = [...Array(30)].map((_, i) => 'P' + (i + 1));
      n.afLcd.ics = 3; n.afLcd.pins = [pins, pins, pins]; window.afLcd.layout(n); render(); commit();
      const z = window.afLcd.geom(n); return { cns: z.drivers.cns.map(c => [c.top, c.top + c.H]), ports: n.ports.length, panel: z.panel, w: n.w, h: n.h };
    });
    expect(r.ports).toBe(90);
    for (let i = 1; i < 3; i++) expect(r.cns[i][0]).toBeGreaterThanOrEqual(r.cns[i - 1][1]);
    expect(Math.max(r.w, r.h)).toBeGreaterThan(Math.max(r.panel.w, r.panel.h));
    await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd.ics = 1; n.afLcd.pins = [['VDD', 'LVDS'], ['VDD'], ['VDD']]; window.afLcd.layout(n); render(); commit(); });
  });

  it('FPC colour (preset or custom) and trace count apply to every FPC, the backlight one too (LM7b)', async () => {
    const look = () => app.eval(() => { const g = document.getElementById(model.nodes.find(x => x.afSym === 'lcd').id).querySelector('.af24-glyph'); return { fills: [...g.querySelectorAll('.lcd-fpc,.lcd-blu-fpc')].map(p => p.getAttribute('fill')), traces: [...g.querySelectorAll('.lcd-trace')].map(p => (p.getAttribute('d').match(/M/g) || []).length) }; });
    await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd.bl = { ...n.afLcd.bl, type: 'direct' }; window.afLcd.layout(n); render(); });
    let l = await look(); expect(l.fills).toEqual(['#F3DDC1', '#F3DDC1']); expect(l.traces).toEqual([4, 4]);
    await panel(app, async ({ P }) => { P.querySelector('.af50-sw[aria-label="藍"]').click(); });
    await panel(app, async ({ P }) => { const i = P.querySelector('#af50-fpc-lines'); i.value = '6'; i.dispatchEvent(new Event('change')); });
    l = await look(); expect(l.fills).toEqual(['#D6E4F5', '#D6E4F5']); expect(l.traces).toEqual([6, 6]);
    await panel(app, async ({ P }) => { const c = P.querySelector('.af50-sw-custom'); c.value = '#336699'; c.dispatchEvent(new Event('change')); });
    await panel(app, async ({ P }) => { const i = P.querySelector('#af50-fpc-lines'); i.value = '0'; i.dispatchEvent(new Event('change')); });
    l = await look(); expect(l.fills).toEqual(['#336699', '#336699']); expect(l.traces).toEqual([]);
    expect(await app.eval(() => { const a = model.nodes.find(x => x.afSym === 'lcd').afLcd; return [a.fpcColor, a.fpcLines]; })).toEqual(['#336699', 0]);
    await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); Object.assign(n.afLcd, { fpcColor: 'copper', fpcLines: 4 }); n.afLcd.bl = { ...n.afLcd.bl, type: 'none' }; window.afLcd.layout(n); render(); commit(); });
  });

  it('each IC connector pin has a type (電源／接地／訊號／匯流排), from its name until changed; it follows renames (LM7c)', async () => {
    await panel(app, async ({ P }) => { const ta = P.querySelector('.af50-pins textarea'); ta.value = 'Power\nVDD\nLVDS'; ta.dispatchEvent(new Event('blur')); });
    // LM8e: a closed list showing only the pins set by hand; any other pin through the picker
    const kinds = () => app.eval(() => { const d = document.querySelector('#inspector .af50-pin-types'); return { sum: d.querySelector('summary').textContent, open: d.open, rows: [...d.querySelectorAll('label.af50-blu-type')].map(r => [r.querySelector('span').textContent, r.querySelector('select').value]), others: [...d.querySelectorAll('.af50-type-pick select')[0]?.options || []].map(o => o.textContent) }; });
    await panel(app, async () => {});
    expect(await kinds()).toEqual({ sum: '腳位類型：全部依名稱', open: false, rows: [], others: ['Power', 'VDD', 'LVDS'] });
    await panel(app, async ({ P }) => { const [pick, kind] = P.querySelectorAll('.af50-type-pick select'); pick.value = '0'; pick.dispatchEvent(new Event('change')); kind.value = 'power'; kind.dispatchEvent(new Event('change')); });
    let r = await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); return { port: n.ports.find(p => p.afCn === 0 && p.name === 'Power').type, ink: document.getElementById(n.id).querySelector('.lcd-pin').getAttribute('fill'), t: n.afLcd.ptypes[0] }; });
    expect(r).toEqual({ port: 'power', ink: '#A2541A', t: ['power', '', ''] });
    await panel(app, async ({ P }) => { const ta = P.querySelector('.af50-pins textarea'); ta.value = 'GND\nPower\nVDD\nLVDS'; ta.dispatchEvent(new Event('blur')); });
    await panel(app, async () => {});
    expect(await kinds()).toMatchObject({ sum: '腳位類型：1 腳自訂', rows: [['Power', 'power']], others: ['GND', 'VDD', 'LVDS'] });
    // back to the name's kind from the row
    await panel(app, async ({ P }) => { const s = P.querySelector('.af50-pin-types label select'); s.value = ''; s.dispatchEvent(new Event('change')); });
    expect((await kinds()).rows).toEqual([]);
    await panel(app, async ({ P }) => { const [pick, kind] = P.querySelectorAll('.af50-type-pick select'); pick.value = '1'; pick.dispatchEvent(new Event('change')); kind.value = 'power'; kind.dispatchEvent(new Event('change')); });
    await app.eval(() => window.afLcd.setLvds(model.nodes.find(x => x.afSym === 'lcd'), 2));
    expect(await app.eval(() => model.nodes.find(x => x.afSym === 'lcd').afLcd.ptypes[0])).toEqual(['', 'power', '', '', '']);
    await app.eval(() => window.afLcd.setLvds(model.nodes.find(x => x.afSym === 'lcd'), 1));
  });

  it('is saved and reopened with its ICs, pins and wires; the export draws ICs and connectors', async () => {
    const before = await state(app);
    const svg = await app.eval(() => exportSvgDocument(false).source);
    expect(svg).toContain('CN1'); expect(svg).toContain('class="lcd-fpc"'); expect(svg).toContain('Source IC');
    const saved = await app.eval(() => projectData());
    app.page.on('dialog', d => d.accept());
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(800);
    const s = await state(app);
    expect(s.a).toEqual(before.a);
    expect(s.ports.map(p => [p.id, p.name, p.cn, p.pin, p.bus])).toEqual(before.ports.map(p => [p.id, p.name, p.cn, p.pin, p.bus]));
    expect(s.edges.map(e => [e.a, e.b, e.kind])).toEqual(before.edges.map(e => [e.a, e.b, e.kind]));
  });

  it('English: the same defaults', async () => {
    const en = await openApp({ locale: 'en' });
    try {
      await en.createProject('function', { examples: false }); await setup(en);
      const s = await state(en); expect(s.ports.length).toBe(12);
      expect(await en.eval(() => window.afLcd.icName(model.nodes.find(x => x.afSym === 'lcd'), 1))).toBe('TDDI 2');
    } finally { await en.close(); }
  });
});
