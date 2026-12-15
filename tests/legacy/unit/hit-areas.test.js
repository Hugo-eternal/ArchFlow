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

  it('LB1: no pin covers the resize corner of a library block, at 100 % and 50 %', async () => {
    // the MCU's GPIO pin at 80 % of the right side, and PMIC / SoC, put their hit circle over the corner, so dragging
    // it pulled a wire instead of resizing (user 2026-12-15)
    const r = await app.eval(() => {
      const v = document.getElementById('view').getBoundingClientRect(), out = {};
      for (const i of window.afLib.items.filter(i => !i.hidden)) {
        window.afLib.insert(i.id, { x: v.left + 160, y: v.top + 160 }); // clear of the inspector on the right
        const n = model.nodes.at(-1), el = document.getElementById(n.id), rz = el?.querySelector(':scope > .resize');
        if (rz && rz.getClientRects().length) for (const z of [1, 0.5]) {
          camera.z = z; applyCamera();
          const b = rz.getBoundingClientRect(), hit = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2);
          out[i.id + '@' + z] = hit?.closest('.resize') === rz ? 'resize' : (hit?.closest('.port') ? 'pin' : hit?.className?.baseVal ?? hit?.className);
        }
        camera.z = 1; applyCamera(); select(null); model.nodes = model.nodes.filter(x => x !== n); render(); commit();
      }
      return out;
    });
    expect(Object.keys(r).length).toBeGreaterThan(6);
    for (const [k, v] of Object.entries(r)) expect(v, k).toBe('resize');
    expect(app.errors).toEqual([]);
  });

  it('LQ4: zoomed-out resize corner leaves every pin centre and the bottom-right pin neighbourhood hittable', async () => {
    const r = await app.eval(() => {
      const v = document.getElementById('view').getBoundingClientRect();
      const misses = [], grid = {};
      for (const item of window.afLib.items.filter(i => !i.hidden && !i.sym)) {
        window.afLib.insert(item.id, { x: v.left + 160, y: v.top + 160 });
        const n = model.nodes.at(-1), el = document.getElementById(n.id), rz = el.querySelector(':scope > .resize');
        for (const z of [1, 0.75, 0.5, 0.35]) {
          camera.z = z; applyCamera();
          const rb = rz.getBoundingClientRect();
          const rh = document.elementFromPoint((rb.left + rb.right) / 2, (rb.top + rb.bottom) / 2);
          if (rh?.closest('.resize') !== rz) misses.push(`${item.id}@${z}:resize`);
          for (const port of el.querySelectorAll('.port')) {
            const pb = port.getBoundingClientRect(), cx = (pb.left + pb.right) / 2, cy = (pb.top + pb.bottom) / 2;
            if (document.elementFromPoint(cx, cy)?.closest('.port') !== port) {
              misses.push(`${item.id}@${z}:pin:${port.querySelector('.pinname')?.textContent || port.dataset.port}`);
            }
          }
          if (['blk_mcu', 'blk_pmic', 'blk_soc'].includes(item.id) && (z === 0.75 || z === 0.5 || z === 0.35)) {
            const ports = [...el.querySelectorAll('.port')].sort((a, b) => {
              const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect();
              return (br.left + br.top) - (ar.left + ar.top);
            });
            const cornerPin = ports[0], pb = cornerPin.getBoundingClientRect();
            const cx = (pb.left + pb.right) / 2, cy = (pb.top + pb.bottom) / 2;
            let hits = 0;
            for (let dx = -8; dx <= 8; dx += 2) for (let dy = -8; dy <= 8; dy += 2) {
              if (document.elementFromPoint(cx + dx, cy + dy)?.closest('.port') === cornerPin) hits++;
            }
            grid[`${item.id}@${z}`] = hits;
          }
        }
        camera.z = 1; applyCamera(); select(null); model.nodes = model.nodes.filter(x => x !== n); render(); commit();
      }
      return { misses, grid };
    });
    expect(r.misses).toEqual([]);
    const minHits = { '0.75': 65, '0.5': 38, '0.35': 32 }; // theoretical max without .resize is 81@0.75, 49@0.5/0.35
    for (const [k, count] of Object.entries(r.grid)) {
      const z = k.split('@')[1];
      expect(count, k).toBeGreaterThanOrEqual(minHits[z]);
    }
    expect(app.errors).toEqual([]);
  });
});
