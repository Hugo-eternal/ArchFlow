// module: designs:function — v2-fix R1 (user report 2026-11-29): text follows a resized block both ways.
// V2.10.1 multiplied the current sizes by min(w ratio, h ratio) on every resize, so shrinking shrank the text but
// growing one side never grew it, and shrinking then growing back left it smaller than before (20 → 13.8 → 18.5).
// Now sizes are relative to a base: shrinking uses the smaller ratio, growing the geometric mean; back to the
// base size restores the text exactly; a size changed by hand becomes the new base; a rejected resize says nothing.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('text follows a resized block (R1)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function');
    // under a loaded full run later patches (placement, routing) can still be settling after createProject's 600 ms and
    // would undo the layout set below (the shrink was then rejected: 「未套用：方塊不重疊…」): give them time first
    await new Promise(r => setTimeout(r, 1000));
    // EX1: the starter's blocks are compact now (MCU 200 x 80); these steps were written for a 260 x 160 MCU with the
    // radio module right next to it, so give it that size and move the supply out of the way
    await app.eval(() => { const [, mcu, , psu] = model.nodes; mcu.w = 260; mcu.h = 160; psu.y = 300; for (const e of model.edges) e.manual = null; render(); commit(); camera.z = 1; applyCamera(); }); // the drags below are in screen px at 100 %
  });
  afterAll(async () => { await app?.close(); });

  const info = () => app.eval(() => { const n = model.nodes[1]; return { w: n.w, h: n.h, title: Math.round(n.appearance.titleSize * 10) / 10, sub: Math.round((n.afFont?.subtitle || 0) * 10) / 10, note: document.getElementById('notice').textContent }; });
  const drag = async (dx, dy) => {
    const h = await app.eval(() => { const r = document.querySelector('#' + model.nodes[1].id + ' .resize').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const m = app.page.mouse;
    const before = await info();
    // under load a floating card (first-run tips, placed a moment later) can still sit over the handle: wait until the
    // handle is what the pointer would hit
    for (let t = 0; t < 20; t++) { if (await app.eval(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.resize'), [h.x, h.y])) break; await new Promise(r => setTimeout(r, 100)); }
    await m.move(h.x, h.y); await m.down(); await m.move(h.x + dx / 2, h.y + dy / 2, { steps: 5 }); await m.move(h.x + dx, h.y + dy, { steps: 5 }); await m.up();
    // under a loaded full run the resize can land a little later than 200 ms: wait (up to 2 s) for the size to change;
    // a rejected resize keeps it, so the wait just runs out there
    for (let t = 0; t < 10; t++) { await new Promise(r => setTimeout(r, 200)); const now = await info(); if (now.w !== before.w || now.h !== before.h) return now; }
    return info();
  };

  it('shrinks with the block and grows back to the same size', async () => {
    const start = await info();
    expect(start).toMatchObject({ w: 260, h: 160, title: 20 });
    const small = await drag(-80, -40);
    expect(small).toMatchObject({ w: 180, h: 120, title: 13.8 });
    expect(small.note).toMatch(/69%/);
    const back = await drag(80, 40);
    expect(back).toMatchObject({ w: 260, h: 160, title: 20 });
  });

  it('growing one side grows the text (geometric mean)', async () => {
    const r = await drag(0, 80);
    expect(r).toMatchObject({ w: 260, h: 240 });
    expect(r.title).toBeCloseTo(20 * Math.sqrt(1.5), 0);
  });

  it('a size changed by hand becomes the new base', async () => {
    await app.eval(() => { const n = model.nodes[1]; n.appearance = { ...n.appearance, titleSize: 30 }; render(); commit(); });
    const r = await drag(0, -80);
    expect(r).toMatchObject({ w: 260, h: 160 });
    expect(r.title).toBeCloseTo(30 * 160 / 240, 0);
  });

  it('a resize rejected by the grid rules leaves the text and does not report a scale', async () => {
    const before = await info();
    const r = await drag(200, 0);
    expect(r.w).toBe(before.w); // grows into the next block: rejected
    expect(r.title).toBe(before.title);
    expect(r.note).not.toMatch(/文字已跟著方塊縮放/);
  });
});
