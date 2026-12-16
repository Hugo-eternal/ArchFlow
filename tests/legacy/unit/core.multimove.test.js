// module: core — v2-fix N9b: the selected blocks move together (drag one of them, or arrow keys).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('moving several blocks together (N9b)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });
  const pos = () => app.eval(() => Object.fromEntries(model.nodes.map(n => [n.id, [n.x, n.y]])));

  it('dragging one selected block moves all of them by the same grid step, as one undo step', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => { const [a, b] = model.nodes; window.afMulti.set([a.id, b.id], { quiet: true }); return model.nodes.map(n => n.id); });
    const p0 = await pos(), steps = await app.eval(() => past.length);
    const box = await app.page.locator('#' + ids[0] + ' .head').boundingBox();
    const z = await app.eval(() => camera.z);
    await app.page.mouse.move(box.x + 20, box.y + 10); await app.page.mouse.down();
    await app.page.mouse.move(box.x + 20, box.y + 10 - 200 * z, { steps: 8 }); await app.page.mouse.up();
    const p1 = await pos();
    const dy = p1[ids[0]][1] - p0[ids[0]][1];
    expect(dy).toBeLessThan(-150);
    expect(p1[ids[1]]).toEqual([p0[ids[1]][0], p0[ids[1]][1] + dy]);
    expect(p1[ids[0]][0]).toBe(p0[ids[0]][0]);
    for (const id of ids.slice(2)) expect(p1[id]).toEqual(p0[id]);
    expect(await app.eval(() => past.length)).toBe(steps + 1);
    expect(await app.eval(() => window.afMulti.ids().length)).toBe(2);
    await app.eval(() => undo());
    expect(await pos()).toEqual(p0);
  });

  it('a click without dragging selects only that block; arrow keys move the group one grid cell; an overlapping move is refused', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => { const [a, b] = model.nodes; window.afMulti.set([a.id, b.id], { quiet: true }); return model.nodes.map(n => n.id); });
    const p0 = await pos(), g = await app.eval(() => Number(model.afGrid?.size) || 10);
    await app.eval(() => document.activeElement?.blur?.());
    await app.page.keyboard.press('ArrowLeft');
    const p1 = await pos();
    expect(p1[ids[0]]).toEqual([p0[ids[0]][0] - g, p0[ids[0]][1]]);
    expect(p1[ids[1]]).toEqual([p0[ids[1]][0] - g, p0[ids[1]][1]]);
    await app.page.keyboard.press('Shift+ArrowLeft');
    expect((await pos())[ids[0]][0]).toBe(p0[ids[0]][0] - 6 * g);
    // move the group onto the third block: refused, nothing moves
    const blocked = await app.eval(() => { for (let i = 0; i < 400; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); return { notice: document.getElementById('notice').textContent }; });
    expect(blocked.notice).toMatch(/前方有其他方塊|未套用：/);   // AR14: one wording
    expect(await app.eval(() => { const b = model.nodes.map(n => ({ ...size(n), x: n.x, y: n.y })); return b.some((a, i) => b.some((c, j) => j > i && a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h)); })).toBe(false);
    await app.page.locator('#' + ids[1] + ' .head').click();
    expect(await app.eval(() => [window.afMulti.ids().length, selection?.id])).toEqual([0, ids[1]]);
    expect(app.errors).toEqual([]);
  });
  it('FB7: Alt + drag copies the block (or the selected blocks) and leaves the original; one undo step; Alt + click changes nothing', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => model.nodes.map(n => n.id));
    const p0 = await pos(), n0 = ids.length, steps = await app.eval(() => past.length), z = await app.eval(() => camera.z);
    const drag = async (id, dy) => { const box = await app.page.locator('#' + id + ' .head').boundingBox(); await app.page.keyboard.down('Alt'); await app.page.mouse.move(box.x + 20, box.y + 10); await app.page.mouse.down(); if (dy) await app.page.mouse.move(box.x + 20, box.y + 10 - dy * z, { steps: 8 }); await app.page.mouse.up(); await app.page.keyboard.up('Alt'); };
    await drag(ids[0], 0);
    expect(await app.eval(() => [model.nodes.length, past.length])).toEqual([n0, steps]);
    await drag(ids[0], 200);
    const r = await app.eval(id => { const o = model.nodes.find(n => n.id === id), c = model.nodes[model.nodes.length - 1]; return { count: model.nodes.length, steps: past.length, orig: [o.x, o.y], copy: [c.x, c.y], name: [o.partNumber, c.partNumber], sel: selection?.id === c.id }; }, ids[0]);
    expect(r.count).toBe(n0 + 1);
    expect(r.steps).toBe(steps + 1);
    expect(r.orig).toEqual(p0[ids[0]]);
    expect(r.copy[0]).toBe(p0[ids[0]][0]);
    expect(r.copy[1]).toBeLessThan(p0[ids[0]][1] - 150);
    if (r.name[0]) expect(r.name[1]).toBe(r.name[0] + ' 2');
    expect(r.sel).toBe(true);
    await app.eval(() => undo());
    expect(await app.eval(() => model.nodes.length)).toBe(n0);
    expect(await pos()).toEqual(p0);
    // two selected blocks: both are copied with the wires between them
    const wires = await app.eval(([a, b]) => { window.afMulti.set([a, b], { quiet: true }); return model.edges.filter(e => [a, b].includes(e.a.node) && [a, b].includes(e.b.node)).length; }, ids);
    const e0 = await app.eval(() => model.edges.length);
    await drag(ids[0], 200);
    const m = await app.eval(() => ({ count: model.nodes.length, edges: model.edges.length, multi: window.afMulti.ids(), last: model.nodes.slice(-2).map(n => n.id) }));
    expect(m.count).toBe(n0 + 2);
    expect(m.edges).toBe(e0 + wires);
    expect(m.multi.sort()).toEqual(m.last.sort());
    expect(await pos().then(p => ids.map(id => p[id]))).toEqual(ids.map(id => p0[id]));
    expect(app.errors).toEqual([]);
  });

  it('CR10: an interrupted drag (pointercancel or lost capture) puts everything back; an Alt-drag copy does not stay, and nothing follows the mouse afterwards', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => model.nodes.map(n => n.id));
    const p0 = await pos(), n0 = ids.length, steps = await app.eval(() => past.length), z = await app.eval(() => camera.z);
    const interrupted = async (alt, how) => {
      await app.eval(() => window.afMulti.clear());
      const box = await app.page.locator('#' + ids[0] + ' .head').boundingBox(), x = box.x + 20, y = box.y + 10;
      if (alt) await app.page.keyboard.down('Alt');
      else await app.eval(([a, b]) => window.afMulti.set([a, b], { quiet: true }), ids);
      await app.page.mouse.move(x, y); await app.page.mouse.down(); await app.page.mouse.move(x, y - 200 * z, { steps: 8 });
      await app.eval(how => { const v = document.getElementById('view'); if (how === 'cancel') v.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })); else v.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 1 })); }, how);
      await app.page.mouse.move(x + 150, y - 300 * z, { steps: 6 });
      await app.page.mouse.up(); if (alt) await app.page.keyboard.up('Alt');
      return app.eval(() => ({ count: model.nodes.length, steps: past.length }));
    };
    for (const [alt, how] of [[true, 'cancel'], [true, 'capture'], [false, 'cancel']]) {
      expect(await interrupted(alt, how)).toEqual({ count: n0, steps });
      expect(await pos()).toEqual(p0);
    }
    expect(app.errors).toEqual([]);
  });
});
