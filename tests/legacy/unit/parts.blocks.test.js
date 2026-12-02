// module: designs:function — v2-fix AD5: the parts library starts with a "Common blocks" category
// (Buck, LDO, Buck-boost, PMIC, MCU, SoC, Deserializer, TCON, TDDI, Source IC/DDI, Gate IC; E2 removed Sensor). Each inserts as a normal block with typed
// pins: supply pins are power pins, so a wire from a converter output to a VDD pin becomes a power wire,
// and converters/loads get the matching power-view role.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const BLOCKS = ['blk_buck', 'blk_ldo', 'blk_bb', 'blk_pmic', 'blk_mcu', 'blk_soc', 'blk_deser']; // E2 removed the sensor; E7 hides the display drivers

describe('common blocks (AD5)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('is the first category and lists the common blocks first', async () => {
    const r = await app.eval(() => ({ cat: window.afLib.cats[0], first: window.afLib.items.slice(0, 7).map(i => i.id), lcd: window.afLib.items[7].id, next: window.afLib.items[8].cat }));
    expect(r.cat).toEqual(['blk', '常用方塊', 'Common blocks']);
    expect(r.first).toEqual(BLOCKS);
    expect(r.lcd).toBe('blk_lcd'); // LM1: the LCD module (one part, its own tests in lcd.module) ends the common blocks
    expect(r.next).toBe('pas');
  });

  it('each block inserts with typed pins, its name, a subtitle and a role', async () => {
    const r = await app.eval(ids => {
      const v = document.getElementById('view').getBoundingClientRect(), out = {};
      for (const id of ids) {
        const ok = window.afLib.insert(id, { x: v.left + v.width / 2, y: v.top + v.height / 2 });
        const n = model.nodes.at(-1);
        out[id] = { ok, sym: !!n.afSym, name: n.partNumber, title: n.title, role: n.role, pins: n.ports.map(p => [p.name, p.side, p.type]) };
        select(null); model.nodes = model.nodes.filter(x => x !== n); render(); commit();
      }
      return out;
    }, BLOCKS);
    for (const [id, x] of Object.entries(r)) {
      expect(x.ok, id).toBe(true);
      expect(x.sym, id).toBe(false);
      expect(x.name, id).toBeTruthy();
      expect(x.title, id).toBeTruthy();
      for (const [, side, type] of x.pins) { expect(['l', 'r', 't', 'b']).toContain(side); expect(['in', 'out', 'io', 'power', 'gnd']).toContain(type); }
    }
    const types = id => Object.fromEntries(r[id].pins.map(p => [p[0], p[2]]));
    for (const id of ['blk_buck', 'blk_ldo', 'blk_bb']) { expect(types(id)).toMatchObject({ VIN: 'power', VOUT: 'power', EN: 'in' }); expect(r[id].role).toBe('converter'); }
    expect(types('blk_pmic')).toMatchObject({ VIN: 'power', AVDD: 'power', AVEE: 'power', VGH: 'power', VGL: 'power', I2C: 'io' });
    for (const id of ['blk_mcu', 'blk_soc', 'blk_deser']) { expect(types(id).VDD).toBe('power'); expect(r[id].role).toBe('load'); }
    expect(types('blk_deser')).toMatchObject({ LINK: 'in', LVDS: 'out' });
  });

  it('a wire drawn from a Buck VOUT to an MCU VDD is a power wire', async () => {
    const kind = await app.eval(async () => {
      model = { nodes: [], edges: [], junctions: [], texts: [] }; render(); commit();
      const v = document.getElementById('view');
      const vr = v.getBoundingClientRect();
      window.afLib.insert('blk_buck', { x: vr.left + 200, y: vr.top + 250 });
      window.afLib.insert('blk_mcu', { x: vr.left + 650, y: vr.top + 250 });
      await new Promise(r => setTimeout(r, 100));
      const [b, m] = model.nodes, pin = (n, name) => document.querySelector(`#${n.id} [data-port="${n.ports.find(p => p.name === name).id}"]`);
      const at = el => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
      const A = pin(b, 'VOUT'), B = pin(m, 'VDD');
      A.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, buttons: 1, ...at(A) }));
      v.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, buttons: 1, ...at(B) }));
      v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, button: 0, ...at(B) }));
      await new Promise(r => setTimeout(r, 100));
      return model.edges.at(-1)?.kind;
    });
    expect(kind).toBe('power');
  });

  it('E2: no sensor and no board-to-board connector in the library or the connector type choice', async () => {
    const r = await app.eval(() => ({ ids: window.afLib.items.map(i => i.id) }));
    expect(r.ids).not.toContain('blk_sensor');
    expect(r.ids).not.toContain('conn_b2b');
    expect(r.ids).toContain('conn_fpc');
  });

  // E7 (user decision): TCON, TDDI, Source IC/DDI, Gate IC and the polarised capacitor are no longer listed,
  // but an old file that has them still draws them (the registry keeps the entries, marked hidden)
  it('E7: hidden entries are not listed but still draw', async () => {
    const r = await app.eval(() => {
      const ids = window.afLib.items.map(i => i.id), v = document.getElementById('view').getBoundingClientRect();
      const ok = window.afLib.insert('capp', { x: v.left + 300, y: v.top + 300 }), n = model.nodes.at(-1);
      return { ids, ok, glyph: !!document.querySelector('#' + n.id + ' .af24-glyph path') };
    });
    for (const id of ['blk_tcon', 'blk_tddi', 'blk_sic', 'blk_gic', 'capp']) expect(r.ids).not.toContain(id);
    expect(r).toMatchObject({ ok: true, glyph: true });
  });
});
