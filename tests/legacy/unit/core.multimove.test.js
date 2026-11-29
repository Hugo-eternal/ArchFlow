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
    expect(blocked.notice).toMatch(/前方有其他方塊|未套用，原圖已保留/);
    expect(await app.eval(() => { const b = model.nodes.map(n => ({ ...size(n), x: n.x, y: n.y })); return b.some((a, i) => b.some((c, j) => j > i && a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h)); })).toBe(false);
    await app.page.locator('#' + ids[1] + ' .head').click();
    expect(await app.eval(() => [window.afMulti.ids().length, selection?.id])).toEqual([0, ids[1]]);
    expect(app.errors).toEqual([]);
  });
});
