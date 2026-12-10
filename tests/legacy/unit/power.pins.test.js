// module: designs:power — v2-fix M4: power blocks use the function-block pin model.
// V2.10.1 kept power pins in left/right "slots" (ioConfig) and, with the grid off, re-created and
// re-spaced them on every render (normalizeSlots); the panel offered only per-side add / show.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// One page for the default-locale describes of this file (each sets up its own project): 2 app loads → 1 (VS2).
let shared = null;
const sharedApp = () => (shared ??= openApp());
afterAll(async () => { await (await shared)?.close(); });

describe('power block pins', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });

  it('the power block panel shows the function pin table (side per pin, bidirectional pins)', async () => {
    await app.createProject('power');
    const r = await app.eval(() => {
      select({ type: 'node', id: model.nodes[1].id });
      const io = document.querySelector('[data-pd-group=io]');
      return { table: !!io?.querySelector('.af15-ports'), sides: io?.querySelectorAll('.af15-ports select').length || 0, text: io?.textContent.replace(/\s+/g, ' ') || '' };
    });
    expect(r.table).toBe(true);
    expect(r.sides).toBeGreaterThan(0);
    expect(r.text).toContain('雙向');
    expect(app.errors).toEqual([]);
  });

  it('with the grid off, rendering keeps pins as they are (no slot re-spacing), and a pin may sit on the top edge', async () => {
    await app.createProject('power');
    const r = await app.eval(() => {
      model.afGrid = { ...(model.afGrid || {}), enabled: false };
      const n = model.nodes[1];
      n.ports.push({ id: 'pTop', name: 'EN', side: 't', t: 0.3, type: 'in', showLabel: true });
      const before = JSON.stringify(n.ports);
      render(); commit(); render();
      return { same: JSON.stringify(n.ports) === before, top: n.ports.find(p => p.id === 'pTop')?.side };
    });
    expect(r).toEqual({ same: true, top: 't' });
    expect(app.errors).toEqual([]);
  });
});

// v2-fix M5: the parts library, connectors and the LCD module also work in power designs
describe('parts in power designs', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });

  it('a resistor and a connector insert into a power design', async () => {
    await app.createProject('power');
    const r = await app.eval(() => {
      const v = document.getElementById('view').getBoundingClientRect(), at = { x: v.left + v.width / 2, y: v.top + v.height / 2 }, n0 = model.nodes.length;
      // click-to-add (no drop point): the part goes to a free spot
      const res = window.afLib.insert('res'), conn = window.afLib.insert('conn_fpc');
      return { available: window.afLib.available(), res, conn, syms: model.nodes.slice(n0).map(n => n.afSym || (n.afConn ? 'conn' : 'block')), mode: designMode() };
    });
    expect(r.available).toBe(true);
    expect([r.res, r.conn]).toEqual([true, true]);
    expect(r.syms).toContain('res');
    expect(r.syms).toContain('conn');
    expect(r.mode).toBe('power');
    expect(app.errors).toEqual([]);
  });
});
