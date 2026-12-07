// module: core — v2-fix FB7: pin and resize hit areas keep at least 16 screen px when the view is zoomed out
// (they were sized in diagram px: about 11 px for a pin at 50 %).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const probe = z => {
  camera.z = z; applyCamera();
  const port = [...document.querySelectorAll('#blocks .block .port')].find(p => p.getClientRects().length);
  const r = port.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
  // outward from the block (inside it, the block's own head and rims are drawn above the pin, as before)
  const b = port.closest('.block').getBoundingClientRect(), out = [[cx - b.left, -1, 0], [b.right - cx, 1, 0], [cy - b.top, 0, -1], [b.bottom - cy, 0, 1]].sort((p, q) => p[0] - q[0])[0];
  const hits = d => document.elementFromPoint(cx + out[1] * d, cy + out[2] * d)?.closest('.port') === port;
  const after = getComputedStyle(port, '::after'), w = parseFloat(after.width) * z;
  return { w, pin7: hits(7) };
};

describe('hit areas keep a screen size (FB7)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('pins: at least 16 screen px from 50 % to 100 %, unchanged at 100 % and above', async () => {
    for (const z of [0.5, 0.75]) {
      const r = await app.eval(probe, z);
      expect(r.w).toBeGreaterThanOrEqual(15.9);
      expect(r.pin7).toBe(true);
    }
    expect((await app.eval(probe, 1)).w).toBeCloseTo(22, 0);
    expect((await app.eval(probe, 2)).w).toBeCloseTo(44, 0);
    expect((await app.eval(probe, 0.25)).w).toBeCloseTo(10, 0); // capped at 40 diagram px so neighbouring pins stay apart
  });

  it('the resize corner of a block is at least 16 screen px', async () => {
    const w = await app.eval(() => { camera.z = 0.5; applyCamera(); const el = document.querySelector('#blocks .block .resize'); if (!el) return null; return parseFloat(getComputedStyle(el, '::after').width) * camera.z; });
    if (w !== null) expect(w).toBeGreaterThanOrEqual(15.9);
    expect(app.errors).toEqual([]);
  });
});
