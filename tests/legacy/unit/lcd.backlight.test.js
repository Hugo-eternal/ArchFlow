// module: designs:function — v2-fix LM4 (docs/lcd-module.md §4): backlight none / direct-lit (LED Driver in the module,
// BLU connector VIN EN PWM) / edge-lit (external driver, LED+ LED− ×strings); BLU layer behind the glass; board
// evaluation (LEDs, string voltage, total current, power); BLU pins editable with types; wires kept by name.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const lcd = 'model.nodes.find(x => x.afSym === "lcd")';
const setup = app => app.eval(async () => {
  const v = document.getElementById('view').getBoundingClientRect();
  window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); await new Promise(r => setTimeout(r, 50));
  const n = model.nodes.find(x => x.afSym === 'lcd');
  model.nodes.push({ id: 'src', x: n.x - 120, y: n.y + n.h + 260, w: 200, h: 120, title: '', partNumber: 'MCU', ref: 'U9', text: '', color: '#355c82', ports: [makePin('12V', 't', 0.3, 'power'), makePin('EN', 't', 0.7, 'out')], showMetrics: {} });
  render(); commit();
});
const wire = (app, from, cn, pin) => app.eval(async ([from, cn, pin]) => {
  const n = model.nodes.find(x => x.afSym === 'lcd'), s = model.nodes.find(x => x.id === 'src'), p = n.ports.find(q => q.afCn === cn && q.name === pin);
  const A = document.querySelector(`#${s.id} [data-port="${s.ports[from].id}"]`), B = document.querySelector(`#${n.id} [data-port="${p.id}"]`);
  const at = el => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; }, v = document.getElementById('view');
  A.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, buttons: 1, ...at(A) }));
  v.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, buttons: 1, ...at(B) }));
  v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, button: 0, ...at(B) }));
  await new Promise(r => setTimeout(r, 100));
  const e = model.edges.find(e => e.a.port === p.id || e.b.port === p.id); return e && [e.id, e.kind];
}, [from, cn, pin]);
const blu = app => app.eval(() => {
  const n = model.nodes.find(x => x.afSym === 'lcd'), g = document.getElementById(n.id).querySelector('.af24-glyph'), q = c => [...g.querySelectorAll(c)].map(t => t.textContent);
  return { pins: n.ports.filter(p => p.afCn === 9).map(p => [p.name, p.type, !!p.afBus, p.side]),
    icSides: [...new Set(n.ports.filter(p => p.afCn < 9).map(p => p.side))], layer: g.querySelectorAll('.lcd-blu').length, label: q('.lcd-blu-label'), drv: q('.lcd-led-drv-name'), title: q('.lcd-cn-title').at(-1), names: q('.lcd-blu-pin'), bl: JSON.parse(JSON.stringify(n.afLcd.bl)) };
});
const set = (app, patch) => app.eval(p => { const n = model.nodes.find(x => x.afSym === 'lcd'); select({ type: 'node', id: n.id }); n.afLcd.bl = { ...n.afLcd.bl, ...p }; window.afLcd.layout(n); render(); commit(); }, patch);
const panel = (app, src) => app.eval(async src => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), n = model.nodes.find(x => x.afSym === 'lcd'); select({ type: 'node', id: n.id }); await wait(250);
  const P = document.getElementById('inspector'); await (0, eval)('(' + src + ')')(P, n, wait); await wait(200);
}, src.toString());

// One page for the default-locale describes of this file (each sets up its own project): 3 app loads → 1 (VS2).
let shared = null;
const sharedApp = () => (shared ??= openApp());
afterAll(async () => { await (await shared)?.close(); });

describe('LCD module backlight (LM4)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); await app.createProject('function', { examples: false }); await setup(app); });

  it('none by default: no BLU layer or connector', async () => {
    const s = await blu(app);
    expect(s.bl).toMatchObject({ type: 'none', ser: null, par: null, vf: 3, ifmA: 60, zones: 48, drivers: null, ch: null, pins: null, types: null });
    expect([s.bl.bars, s.bl.barSide]).toEqual([undefined, undefined]); // no light-bar settings (user 2026-12-02)
    expect([s.pins.length, s.layer]).toEqual([0, 0]);
  });

  it('direct-lit: BLU layer, the LED Driver in the module box, CN3・BLU with VIN EN PWM on the bottom edge', async () => {
    await panel(app, async P => { [...P.querySelector('.af24-seg[aria-label="型式"]').querySelectorAll('button')].find(b => b.textContent === '直下式').click(); });
    const s = await blu(app);
    expect(s.pins).toEqual([['VIN', 'power', false, 'b'], ['EN', 'in', false, 'b'], ['PWM', 'in', false, 'b']]);
    expect(s.icSides).toEqual(['l']);
    expect(s).toMatchObject({ layer: 1, label: ['BLU・直下式'], drv: ['LED DRV ×2 · 16ch'], title: 'CN3・BLU', names: ['VIN', 'EN', 'PWM'] });
    expect(await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); return n.ports.every(p => Math.round(p.side === 'l' || p.side === 'r' ? n.y + p.t * n.h : n.x + p.t * n.w) % 10 === 0); })).toBe(true);
  });

  it('the evaluation: LEDs, string voltage, total current and power follow the fields', async () => {
    const ev = () => app.eval(() => [...document.querySelectorAll('#inspector .af50-eval dd')].map(d => d.textContent));
    await panel(app, async () => {});
    expect(await ev()).toEqual(['48 顆（1S48P）', '3.0 V', '2880 mA', '8.6 W', '2 × 16 = 32 ch']); // LM8c: direct-lit, one LED per string; LM8d: 2 drivers × 16 ch
    expect(await app.eval(() => document.querySelector('#inspector .af50-warn')?.textContent)).toBe('Driver 通道 32 ch 少於並數 48 路（只提示）。');
    await set(app, { type: 'edge' }); await panel(app, async () => {});
    expect(await ev()).toEqual(['24 顆（6S4P）', '18.0 V', '240 mA', '4.3 W', '1 × 8 = 8 ch']); // edge-lit defaults (one external driver)
    await set(app, { type: 'direct' }); await panel(app, async () => {});
    await panel(app, async P => { const f = [...P.querySelectorAll('.af50-num')], inp = t => f.find(l => l.textContent.startsWith(t)).querySelector('input'); const ser = inp('串'); ser.value = '6'; ser.dispatchEvent(new Event('change')); });
    await panel(app, async P => { const f = [...P.querySelectorAll('.af50-num')], inp = t => f.find(l => l.textContent.startsWith(t)).querySelector('input'); const par = inp('並'); par.value = '4'; par.dispatchEvent(new Event('change')); });
    expect(await ev()).toEqual(['24 顆（6S4P）', '18.0 V', '240 mA', '4.3 W', '2 × 16 = 32 ch']);
    expect(await app.eval(() => !!document.querySelector('#inspector .af50-warn'))).toBe(false);
    expect(await app.eval(() => window.afLcd.bluEval(model.nodes.find(x => x.afSym === 'lcd')))).toEqual({ leds: 24, v: 18, mA: 240, w: 4.32, channels: 32, short: false });
  });

  it('wires: VIN is a power wire; edited pins (add FAULT, SDA, a type) keep it by name; defaults come back on request', async () => {
    const [vin, kind] = await wire(app, 0, 9, 'VIN'); expect(kind).toBe('power');
    await panel(app, async P => { const ta = P.querySelector('.af50-blu-pins textarea'); ta.value = 'FAULT\nVIN\nEN\nPWM\nSDA'; ta.dispatchEvent(new Event('blur')); });
    let s = await blu(app);
    expect(s.pins.map(p => p[0])).toEqual(['FAULT', 'VIN', 'EN', 'PWM', 'SDA']);
    expect(await app.eval(id => { const n = model.nodes.find(x => x.afSym === 'lcd'), e = model.edges.find(x => x.id === id), r = [e.a, e.b].find(r => r.node === n.id); return n.ports.find(p => p.id === r.port).name; }, vin)).toBe('VIN');
    await panel(app, async P => { const box = P.querySelector('.af50-blu-pins').parentElement.querySelector('.af50-pin-types'), [pick, kind] = box.querySelectorAll('.af50-type-pick select'); pick.value = [...pick.options].find(o => o.textContent === 'SDA').value; pick.dispatchEvent(new Event('change')); kind.value = 'bus'; kind.dispatchEvent(new Event('change')); });
    s = await blu(app); expect(s.pins.find(p => p[0] === 'SDA').slice(1, 3)).toEqual(['in', true]); expect(s.bl.types).toEqual(['', '', '', '', 'bus']);
    // switching to edge-lit keeps edited pins
    await set(app, { type: 'edge' }); s = await blu(app); expect(s.pins.map(p => p[0])).toEqual(['FAULT', 'VIN', 'EN', 'PWM', 'SDA']); expect(s.label).toEqual(['BLU・側入式']); expect(s.drv).toEqual([]);
    await panel(app, async P => { [...P.querySelectorAll('button')].find(b => b.textContent === 'BLU 腳位還原預設').click(); });
    s = await blu(app); expect(s.pins).toEqual([['LED+', 'power', false, 'b'], ['LED−', 'in', true, 'b']]);
    expect(s.names).toEqual(['LED+', 'LED− ×4']);
    expect(await app.eval(id => !!model.edges.find(x => x.id === id), vin)).toBe(false); // VIN is gone
  });

  it('unedited defaults swap with the type (a wire on a pin that disappears is removed); R keeps the BLU next to the IC edge', async () => {
    const [ledp] = await wire(app, 0, 9, 'LED+');
    await set(app, { type: 'direct' }); let s = await blu(app); expect(s.pins.map(p => p[0])).toEqual(['VIN', 'EN', 'PWM']);
    expect(await app.eval(id => !!model.edges.find(x => x.id === id), ledp)).toBe(true); // a type change without the panel keeps ports by row
    await app.eval(() => { select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); window.afLib.rotate(); });
    s = await blu(app); expect(s.icSides).toEqual(['t']); expect(new Set(s.pins.map(p => p[3]))).toEqual(new Set(['l']));
    await app.eval(() => { for (let i = 0; i < 3; i++) window.afLib.rotate(); });
  });

  it('is saved and reopened with the backlight; none removes the connector and its wires', async () => {
    const before = await blu(app);
    const saved = await app.eval(() => projectData());
    app.page.on('dialog', d => d.accept().catch(() => {}));   // the page is shared by the file's describes (VS2): an earlier handler may have accepted it
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(800);
    const s = await blu(app); expect(s.bl).toEqual(before.bl); expect(s.pins).toEqual(before.pins);
    expect(await app.eval(() => exportSvgDocument(false).source.includes('CN3・BLU'))).toBe(true);
    await panel(app, async P => { [...P.querySelector('.af24-seg[aria-label="型式"]').querySelectorAll('button')].find(b => b.textContent === '無').click(); });
    const e = await blu(app); expect([e.pins.length, e.layer]).toEqual([0, 0]);
    expect(await app.eval(() => model.edges.length)).toBe(0);
  });
});

describe('LCD module backlight: output edge and name (LM8b, LM8g)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); await app.createProject('function', { examples: false }); await setup(app); await set(app, { type: 'direct' }); });

  it('the BLU leaves from any edge but the IC edge; R keeps the choice', async () => {
    expect(new Set((await blu(app)).pins.map(p => p[3]))).toEqual(new Set(['b']));
    await panel(app, async P => { [...P.querySelector('.af24-seg[aria-label="輸出邊"]').querySelectorAll('button')].find(b => b.textContent === '上').click(); });
    let s = await blu(app); expect(s.bl.rel).toBe(1); expect(new Set(s.pins.map(p => p[3]))).toEqual(new Set(['t'])); expect(s.icSides).toEqual(['l']);
    // LM12b: the edge opposite the IC edge too
    expect(await app.eval(() => [...document.querySelector('#inspector .af24-seg[aria-label="輸出邊"]').querySelectorAll('button')].map(b => b.textContent))).toEqual(['下', '上', '右']);
    await app.eval(() => { select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); window.afLib.rotate(); });
    s = await blu(app); expect(s.icSides).toEqual(['t']); expect(new Set(s.pins.map(p => p[3]))).toEqual(new Set(['r']));
    await app.eval(() => { for (let i = 0; i < 3; i++) window.afLib.rotate(); });
  });

  it('the BLU name is editable (layer label and connector title) and goes back to automatic when cleared', async () => {
    await panel(app, async P => { const i = P.querySelector('.af50-blu-name input'); i.value = 'BL 主板'; i.dispatchEvent(new Event('blur')); });
    let s = await blu(app); expect([s.bl.label, s.label, s.title]).toEqual(['BL 主板', ['BL 主板'], 'CN3・BL 主板']);
    await panel(app, async P => { const i = P.querySelector('.af50-blu-name input'); i.value = ''; i.dispatchEvent(new Event('blur')); });
    s = await blu(app); expect([s.bl.label, s.label, s.title]).toEqual(['', ['BLU・直下式'], 'CN3・BLU']);
  });
});

describe('LCD module: two backlights (LM8a)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); await app.createProject('function', { examples: false }); await setup(app); await set(app, { type: 'direct' }); });
  const two = () => app.eval(() => {
    const n = model.nodes.find(x => x.afSym === 'lcd'), g = document.getElementById(n.id).querySelector('.af24-glyph'), q = c => [...g.querySelectorAll(c)].map(t => t.textContent), z = window.afLcd.geom(n);
    return { halves: [...g.querySelectorAll('.lcd-blu')].map(r => [+r.getAttribute('x'), +r.getAttribute('width')]), pw: z.pw, a: [n.afLcd.blN, n.afLcd.bl.type, n.afLcd.bl2.type, n.afLcd.bl2.rel], ports: [9, 10].map(cn => [...new Set(n.ports.filter(p => p.afCn === cn).map(p => p.side))]), layers: g.querySelectorAll('.lcd-blu').length, labels: q('.lcd-blu-label'), titles: q('.lcd-cn-title').slice(-2), spans: z.blus.map(b => [b.side, b.top, b.top + b.H]) };
  });

  it('one by default; "2" adds a second backlight beside the first (left / right halves), its own label and CN', async () => {
    expect((await two()).a).toEqual([1, 'direct', 'none', 3]);
    await panel(app, async P => { [...P.querySelector('.af24-seg[aria-label="片數"]').querySelectorAll('button')].find(b => b.textContent === '2').click(); });
    const s = await two();
    // LM12b: the second one leaves from the same edge; the BLU layer is two halves side by side (left / right)
    expect(s).toMatchObject({ a: [2, 'direct', 'direct', 3], ports: [['b'], ['b']], layers: 2, labels: ['BLU2（右）・直下式', 'BLU1（左）・直下式'], titles: ['CN3・BLU1', 'CN4・BLU2'] });
    const [r2, r1] = s.halves; expect(r1[1]).toBeLessThan(s.pw / 2 + 1); expect(r2[0]).toBeGreaterThanOrEqual(r1[0] + r1[1]);
  });

  it('the BLU2 tab edits only the second one; on the same edge the two connectors do not overlap; back to one removes BLU2', async () => {
    await panel(app, async P => { [...P.querySelector('.af24-seg[aria-label="編輯"]').querySelectorAll('button')].find(b => b.textContent === 'BLU2').click(); });
    await panel(app, async P => { [...P.querySelector('.af24-seg[aria-label="型式"]').querySelectorAll('button')].find(b => b.textContent === '側入式').click(); });
    let s = await two(); expect(s.a.slice(1, 3)).toEqual(['direct', 'edge']);
    s = await two(); expect(s.ports).toEqual([['b'], ['b']]); expect(s.spans[1][1]).toBeGreaterThanOrEqual(s.spans[0][2]);
    const saved = await app.eval(() => projectData());
    app.page.on('dialog', d => d.accept().catch(() => {}));   // the page is shared by the file's describes (VS2): an earlier handler may have accepted it
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(800);
    expect((await two()).ports).toEqual([['b'], ['b']]);
    await panel(app, async P => { [...P.querySelector('.af24-seg[aria-label="片數"]').querySelectorAll('button')].find(b => b.textContent === '1').click(); });
    s = await two(); expect(s.ports).toEqual([['b'], []]); expect(s.layers).toBe(1); expect(s.labels).toEqual(['BLU・直下式']);
  });
});
