// module: designs:function — AQ28 (user 2026-12-13: as suggested, about 20 a pin): adding pins one after another made the
// block grow faster and faster (grid on: 10 pins 200 tall, 50 → 1,170, 70 → 3,190, 99 → 6,530; about 66 a pin), because
// the least gap between pins was 1.8 % of the side. With the grid off, past about 50 pins on a side, new pins piled up
// 0.3 apart. The gap is now at most 20 and, when the slots run out, the pins are spread evenly: the side grows 20 a pin.
import { describe, it, expect, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ28 pins keep a 20-unit pitch', () => {
  const apps = [];
  afterAll(async () => { for (const a of apps) await a.close(); });
  for (const grid of [true, false]) {
    it(`70 inputs added in the panel (grid ${grid ? 'on' : 'off'}): about 20 a pin, none closer than 20`, async () => {
      const app = await openApp(); apps.push(app); await app.createProject('function', { examples: false });
      const r = await app.eval(async (grid) => {
        const W = ms => new Promise(r => setTimeout(r, ms));
        document.getElementById('add').click(); await W(300);
        if (!grid) { model.afGrid = { ...(model.afGrid || { version: 1, size: 10, show: true }), enabled: false }; render(); commit(); }
        select({ type: 'node', id: model.nodes[0].id }); await W(100);
        for (let i = 0; i < 70; i++) { [...document.querySelectorAll('#inspector button')].find(b => /^[＋+]\s*(輸入|Input)/.test(b.textContent.trim())).click(); await W(5); }
        const n = model.nodes[0], ys = n.ports.filter(p => p.side === 'l').map(p => p.t * size(n).h).sort((a, b) => a - b);
        return { h: size(n).h, count: ys.length, minGap: Math.min(...ys.slice(1).map((v, k) => v - ys[k])) };
      }, grid);
      expect(r.count).toBe(71);
      expect(r.minGap).toBeGreaterThanOrEqual(19.5);
      expect(r.h).toBeLessThanOrEqual(25 * (r.count + 1));
    }, 60000);
  }
});
