// module: designs:function — v2-fix AR19 (architecture re-audit 2026-12-16): a power symbol dropped on a block named its own
// pin and the block's new pin after its voltage (3.3V); changing the voltage to 5V left both pins named 3.3V (block panel,
// pin hints, the wire's 「3.3V → MCU」). Both follow the voltage now, in the same undo step.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('power symbol voltage renames its pins (AR19)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('3.3V → 5V renames the symbol pin and the block pin; one undo brings both back', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      camera.z = 0.6; camera.x = 0; camera.y = 0; applyCamera?.();
      const v = document.getElementById('view').getBoundingClientRect(), scr = (x, y) => ({ x: v.left + camera.x + x * camera.z, y: v.top + camera.y + y * camera.z });
      window.afLib.insert('blk_mcu', scr(500, 400)); const b = model.nodes.at(-1), z = size(b);
      window.afLib.insert('vcc', scr(b.x + z.w / 2, b.y + 3)); const s = model.nodes.at(-1);
      const e = model.edges.find(x => x.a.node === s.id || x.b.node === s.id), bEnd = e.a.node === b.id ? e.a : e.b;
      const names = () => { const S = model.nodes.find(x => x.id === s.id), B = model.nodes.find(x => x.id === b.id); return [S.partNumber, S.ports[0].name, B.ports.find(p => p.id === bEnd.port)?.name]; };
      const before = names();
      select({ type: 'node', id: s.id }); await wait(50);
      const i = document.querySelector('#inspector input[data-af-live="partNumber"]'), p0 = past.length;
      i.value = '5V'; i.dispatchEvent(new Event('change', { bubbles: true })); await wait(80);
      const after = names(), steps = past.length - p0;
      undo(); await wait(50);
      return { before, after, steps, undone: names() };
    });
    expect(r.before).toEqual(['3.3V', '3.3V', '3.3V']);
    expect(r.after).toEqual(['5V', '5V', '5V']);
    expect(r.steps).toBe(1);
    expect(r.undone).toEqual(['3.3V', '3.3V', '3.3V']);
    expect(app.errors).toEqual([]);
  });
});
