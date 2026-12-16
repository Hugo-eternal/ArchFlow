// module: designs:function — v2-fix AR3 (architecture re-audit 2026-12-16): a part dropped on a block edge is inserted
// and then attached (wired to a new pin of the block). attach() removed "the entry before last" from the undo history,
// assuming the insert had left two; when the wiring failed (too many wires: the part is left beside the block) only one
// entry had been added, so the user's previous, unrelated step was removed and one undo took both away.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('parts dropped on a block edge: one undo step (AR3)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('wired or left beside the block, one undo removes only the dropped part', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      camera.z = 0.6; camera.x = 0; camera.y = 0; applyCamera?.();
      const v = document.getElementById('view').getBoundingClientRect(), scr = (x, y) => ({ x: v.left + camera.x + x * camera.z, y: v.top + camera.y + y * camera.z });
      window.afLib.insert('blk_mcu', scr(500, 400)); const b = model.nodes.at(-1);
      const drop = (k, side) => { const z = size(b), p = side === 'r' ? [b.x + z.w - 4, b.y + z.h / 2 + 10] : side === 'l' ? [b.x + 4, b.y + z.h / 2] : side === 't' ? [b.x + z.w / 2, b.y + 4] : [b.x + z.w / 2, b.y + z.h - 4]; window.afLib.insert(k, scr(...p)); };
      const kinds = () => model.nodes.map(n => n.afSym || n.afPart).join(',');
      const steps = [];
      for (const [k, side] of [['res', 'r'], ['gnd', 'b'], ['vcc', 't'], ['nmos', 'l']]) { const p0 = past.length; drop(k, side); steps.push(past.length - p0); }
      const wired = model.edges.length;
      window.afLib.insert('cap', scr(1400, 900));                // an unrelated step
      const p0 = past.length; drop('conn_fpc', 'r');              // the right edge is full now: left beside the block, unwired
      const fallback = { added: past.length - p0, notice: document.getElementById('notice').textContent, kinds: kinds() };
      undo(); await wait(50);
      const afterUndo = kinds();
      redo(); await wait(50);
      return { steps, wired, fallback, afterUndo, afterRedo: kinds() };
    });
    expect(r.steps).toEqual([1, 1, 1, 1]);
    expect(r.wired).toBe(4);
    expect(r.fallback.added).toBe(1);
    expect(r.fallback.notice).toMatch(/線路太密/);
    expect(r.afterUndo).toBe('blk_mcu,res,gnd,vcc,nmos,cap');   // the capacitor stays
    expect(r.afterRedo).toBe('blk_mcu,res,gnd,vcc,nmos,cap,conn');
    expect(app.errors).toEqual([]);
  });
});
