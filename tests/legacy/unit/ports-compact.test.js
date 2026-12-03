// module: designs:function — v2-fix U7 (UI review): each port took two lines in the block panel (name/side, then
// 名稱 方塊內／方塊外／不顯示), so three ports pushed the rest of the panel below the fold. The per-port position
// row now shows only when the ports differ or 個別設定 is on; the 全部 row still sets every port.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('compact port list (U7)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('one line per port when all match; 個別設定 and a differing port show the rows', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const n = model.nodes.find(n => n.ports.length > 1); select({ type: 'node', id: n.id }); render(); await wait(400);
      const shown = () => [...document.querySelectorAll('#inspector .af15-port .af-port-pos')].filter(e => e.getClientRects().length).length;
      const a = shown(), btn = document.querySelector('#inspector .af-pos-each');
      btn.click(); await wait(100); const b = shown(); btn.click(); await wait(100); const c = shown();
      // one port differs from the default (BD1: new designs default to outside, so this one goes inside) → the rows show without 個別設定
      const g = document.querySelectorAll('#inspector .af15-port .af-pos-seg')[0]; g.children[0].click(); await wait(400);
      const d = shown(), dis = document.querySelector('#inspector .af-pos-each')?.disabled;
      return { ports: n.ports.length, a, b, c, d, dis };
    });
    expect(r.a).toBe(0);
    expect(r.b).toBe(r.ports);
    expect(r.c).toBe(0);
    expect(r.d).toBe(r.ports);
    expect(r.dis).toBe(true);
  });
});
