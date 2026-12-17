// module: designs:function — v2-fix AR4 (architecture re-audit 2026-12-16): copy / paste, Ctrl+D and Alt-drag numbered
// the copy's partNumber like a block name, but a symbol keeps its value, voltage or label there: 10kΩ → 「10kΩ 2」, the
// power symbol drew 「3.3V 2」. Values stay; a reference-like label takes the next free number (CN1 → CN2, R1 → R2).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('copies of parts keep their values (AR4)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('Ctrl+D of a resistor, a power symbol, a labelled LED, a connector, the LCD module and a block', async () => {
    const r = await app.eval(() => {
      const out = {};
      const add = (k, pn) => { window.afLib.insert(k); const n = model.nodes.at(-1); if (pn !== undefined) { n.partNumber = pn; render(); commit(); } return n; };
      const cases = [['res', '10kΩ'], ['vcc', undefined], ['led', 'D1'], ['conn_fpc', undefined], ['blk_lcd', undefined], ['blk_buck', undefined]];
      for (const [k, pn] of cases) {
        const n = add(k, pn);
        select({ type: 'node', id: n.id });
        window.afClipboard.duplicate();
        const copy = model.nodes.at(-1);
        out[k] = [n.partNumber, copy.partNumber];
      }
      return out;
    });
    expect(r.res).toEqual(['10kΩ', '10kΩ']);
    expect(r.vcc).toEqual(['3.3V', '3.3V']);
    expect(r.led).toEqual(['D1', 'D2']);
    expect(r.conn_fpc[1]).toBe('CN' + (Number(r.conn_fpc[0].slice(2)) + 1));
    expect(r.blk_lcd[1]).toBe(r.blk_lcd[0]);
    expect(r.blk_buck[1]).toBe(r.blk_buck[0] + ' 2');            // ordinary blocks are still numbered by name
    expect(app.errors).toEqual([]);
  });

  it('AR5: connectors from the library are numbered CN1, CN2, CN3 (FPC and harness share the numbers)', async () => {
    const r = await app.eval(() => {
      select(null); model.nodes = []; model.edges = []; model.junctions = []; render(); commit();
      const out = [];
      for (const k of ['conn_fpc', 'conn_har', 'conn_fpc']) { window.afLib.insert(k); out.push(model.nodes.at(-1).partNumber); }
      model.nodes.find(n => n.partNumber === 'CN2').partNumber = 'J5';   // a renamed connector frees its number
      window.afLib.insert('conn_fpc'); out.push(model.nodes.at(-1).partNumber);
      return out;
    });
    expect(r).toEqual(['CN1', 'CN2', 'CN3', 'CN4']);
    expect(app.errors).toEqual([]);
  });
});
