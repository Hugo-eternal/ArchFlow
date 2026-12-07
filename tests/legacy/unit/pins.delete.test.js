// module: designs:function — v2-fix FB7: deleting a connected pin from the panel asked with a browser confirm box.
// Now it deletes at once as one undo step and the notice says how to undo (Ctrl+Z).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('deleting a pin: no confirm box, undo instead (FB7)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('a connected pin is deleted with its wires in one step; the notice offers Ctrl+Z; undo restores both', async () => {
    let dialogs = 0; const on = d => { dialogs++; d.dismiss(); }; app.page.on('dialog', on);
    const src = await app.eval(async () => {
      const e = model.edges[0], n = model.nodes.find(x => x.id === e.a.node), p = n.ports.find(x => x.id === e.a.port);
      const wires = model.edges.filter(x => (x.a.node === n.id && x.a.port === p.id) || (x.b.node === n.id && x.b.port === p.id)).length;
      select({ type: 'node', id: n.id }); inspector(); await new Promise(r => setTimeout(r, 50));
      const steps = past.length;
      document.querySelector(`#inspector .af15-port[data-port="${CSS.escape(p.id)}"] .af15-port-del`).click();
      await new Promise(r => setTimeout(r, 50));
      return { node: n.id, port: p.id, name: p.name, wires, edges: model.edges.length, steps, after: past.length,
        gone: !model.nodes.find(x => x.id === n.id).ports.some(x => x.id === p.id), notice: document.getElementById('notice').textContent };
    });
    app.page.off('dialog', on);
    expect(dialogs).toBe(0);
    expect(src.wires).toBeGreaterThan(0);
    expect(src.gone).toBe(true);
    expect(src.after - src.steps).toBe(1);
    expect(src.notice).toContain(src.name);
    expect(src.notice).toContain('Ctrl＋Z');
    const back = await app.eval(src => { undo(); const n = model.nodes.find(x => x.id === src.node); return { pin: n.ports.some(x => x.id === src.port), wires: model.edges.filter(x => (x.a.node === n.id && x.a.port === src.port) || (x.b.node === n.id && x.b.port === src.port)).length }; }, src);
    expect(back).toEqual({ pin: true, wires: src.wires });
    expect(app.errors).toEqual([]);
  });
});
