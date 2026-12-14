// module: designs:function — AQ35: adding an LCD module where the view had no free spot centred the view on the module,
// and the diagram it was added to went out of the view. The view now moves only as far as it takes to show the module
// (as for a new block, AQ20). The quick bar names its text field 「名稱」 like other blocks (it said 「標示」).
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ35 adding an LCD module', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the view moves only as far as needed: the module is in view and most of the diagram still is', async () => {
    await app.createProject('function', { name: 'T', examples: true });
    const r = await app.eval(async () => {
      const v = document.getElementById('view');
      // fill the view: blocks in a grid over the whole visible area, so the module has no free spot in view
      const z = camera.z, W = v.clientWidth / z, H = v.clientHeight / z, x0 = -camera.x / z, y0 = -camera.y / z;
      for (let x = x0; x < x0 + W; x += 180) for (let y = y0; y < y0 + H; y += 120) model.nodes.push({ ...JSON.parse(JSON.stringify(model.nodes[0])), id: 'f' + Math.round(x) + '_' + Math.round(y), x: Math.round(x / 10) * 10, y: Math.round(y / 10) * 10, ports: [] });
      render(); commit();
      const inView = () => model.nodes.filter(n => n.afSym !== 'lcd').filter(n => { const s = size(n), px = n.x * camera.z + camera.x, py = n.y * camera.z + camera.y; return px >= 0 && py >= 0 && px + s.w * camera.z <= v.clientWidth && py + s.h * camera.z <= v.clientHeight; }).length;
      const before = inView(), cam = { ...camera }, vr = v.getBoundingClientRect();
      window.afLib.insert('blk_lcd', { x: vr.left + vr.width / 2, y: vr.top + vr.height / 2 });
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const n = model.nodes.find(x => x.afSym === 'lcd'), px = n.x * camera.z + camera.x, py = n.y * camera.z + camera.y;
      return { before, after: inView(), lcdIn: px >= 0 && py >= 0 && px + n.w * camera.z <= v.clientWidth && py + n.h * camera.z <= v.clientHeight, moved: Math.hypot(camera.x - cam.x, camera.y - cam.y),
        // what centring the module would have moved
        centre: Math.hypot(v.clientWidth / 2 - (n.x + n.w / 2) * cam.z - cam.x, v.clientHeight / 2 - (n.y + n.h / 2) * cam.z - cam.y) };
    });
    expect(r.lcdIn).toBe(true);
    expect(r.moved).toBeGreaterThan(0);
    expect(r.moved).toBeLessThan(r.centre / 2);
    expect(r.after).toBeGreaterThanOrEqual(r.before);
  });
});
