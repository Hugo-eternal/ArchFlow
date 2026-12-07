// module: designs:function — v2-fix FB3: a new pin goes last on its side, so pins added one by one keep their
// creation order (IN1…IN6) with the grid on and off. Before: the new pin started in the middle of the side and
// ties were broken by its random id, giving IN1, IN4, IN6, IN5, IN3, IN2.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('new pins keep creation order (FB3)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  for (const grid of [true, false]) {
    it(`six inputs added one by one read IN1…IN6 (grid ${grid ? 'on' : 'off'})`, async () => {
      const r = await app.eval(async grid => {
        const id = 'b' + (grid ? 'g' : 'n');
        model.afGrid = { ...(model.afGrid || {}), enabled: grid };
        model.nodes.push({ id, x: grid ? 100 : 600, y: 100, w: 200, h: 120, title: '', partNumber: 'MCU', ref: '', text: '', color: '#355c82', ports: [], showMetrics: {} });
        render(); commit();
        const n = () => model.nodes.find(x => x.id === id);
        for (let i = 0; i < 6; i++) { select({ type: 'node', id }); inspector(); document.querySelector('#inspector [data-add-function-port="in"]').click(); await new Promise(res => setTimeout(res, 50)); }
        const at = p => Number.isFinite(p.afGridOffset) ? p.afGridOffset : p.t * n().h;
        return n().ports.filter(p => p.side === 'l').sort((a, b) => at(a) - at(b)).map(p => p.name);
      }, grid);
      expect(r).toEqual(['IN1', 'IN2', 'IN3', 'IN4', 'IN5', 'IN6']);
      expect(app.errors).toEqual([]);
    });
  }
});
