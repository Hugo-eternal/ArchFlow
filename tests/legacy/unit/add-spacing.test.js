// module: designs:function — AQ20 (user 2026-12-13: A): a block added next to the last one was 80 units away, so the two
// blocks' pin names ran together (「OUT VIN」) and a wire to IN looked connected to VIN; and when the new block was off
// screen the view centred on it, pushing the block it was added next to out of sight. Now the gap is at least 160, and
// the view moves only as far as needed to show the new block.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ20 new block spacing', () => {
  let app;
  beforeAll(async () => { app = await openApp({ viewport: { width: 1100, height: 760 } }); await app.createProject('function', { name: 'T', examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('each block added next to the last is at least 160 to its right, tops aligned; the previous block still shows', async () => {
    const r = await app.eval(async () => {
      const add = async () => { document.getElementById('add').click(); await new Promise(r => setTimeout(r, 120)); return model.nodes.at(-1); };
      const shown = n => { const s = size(n), px = n.x * camera.z + camera.x; return Math.min(view.clientWidth, px + s.w * camera.z) - Math.max(0, px); }, inView = n => { const s = size(n), px = n.x * camera.z + camera.x, py = n.y * camera.z + camera.y; return px >= 0 && py >= 0 && px + s.w * camera.z <= view.clientWidth && py + s.h * camera.z <= view.clientHeight; };
      const out = [];
      let prev = await add();
      for (let k = 0; k < 3; k++) { const n = await add(); out.push({ gap: n.x - (prev.x + size(prev).w), dy: n.y - prev.y, prevShown: shown(prev), newVisible: inView(n) }); prev = n; }
      return out;
    });
    for (const s of r) {
      expect(s.gap).toBeGreaterThanOrEqual(160);
      expect(s.dy).toBe(0);
      expect(s.newVisible).toBe(true);
    }
    // the view moves only as far as the new block needs: the block it was added next to still shows (centring the new
    // block used to leave it at the very edge or off screen)
    for (const s of r) expect(s.prevShown).toBeGreaterThanOrEqual(100);
  });
});
