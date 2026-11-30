// module: designs:function — v2-fix U3 (UI review): clicking a port used to open a second, older port editor
// (full-width + buttons, distribute-ports button, dropdowns). A port now belongs to its block: the block panel
// opens with that port's row highlighted, and Delete still removes only that port.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('port click opens the block panel (U3)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('selects the block with the port, highlights its row; Delete removes only the port; undo', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await wait(500);
      const n = model.nodes.find(n => n.ports.length > 2), p = n.ports[1], el = document.querySelector(`#${n.id} [data-port="${p.id}"]`), r = el.getBoundingClientRect();
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, buttons: 1, clientX: r.left + 3, clientY: r.top + 3 }));
      document.getElementById('view').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, button: 0, clientX: r.left + 3, clientY: r.top + 3 }));
      await wait(400);
      const sel = { ...selection }, rows = [...document.querySelectorAll('#inspector .af15-port')], focus = rows.filter(x => x.classList.contains('is-focus')).map(x => x.dataset.port);
      const text = () => document.getElementById('inspector').innerText, withPort = text(); select({ type: 'node', id: n.id }); await wait(300); const plain = text(); select({ type: 'node', id: n.id, port: p.id }); await wait(300);
      const before = n.ports.length, nodes = model.nodes.length;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })); await wait(200);
      const after = [model.nodes.length, model.nodes.find(x => x.id === n.id)?.ports.length, model.nodes.find(x => x.id === n.id)?.ports.some(x => x.id === p.id)];
      document.getElementById('undo').click(); await wait(200);
      return { same: withPort === plain, sel, pid: p.id, nid: n.id, rows: rows.length, focus, before, nodes, after, undone: model.nodes.find(x => x.id === n.id).ports.length };
    });
    expect(r.sel).toEqual({ type: 'node', id: r.nid, port: r.pid });
    expect(r.rows).toBe(r.before);
    expect(r.focus).toEqual([r.pid]);
    expect(r.same).toBe(true); // the same panel as selecting the block
    expect(r.after).toEqual([r.nodes, r.before - 1, false]);
    expect(r.undone).toBe(r.before);
  });
});
