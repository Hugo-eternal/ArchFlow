// module: core — v2-fix N9a: several blocks can be selected (Shift/Ctrl + click, Shift + drag a box)
// and deleted, copied, cut and pasted together.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('selecting several blocks (N9a)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });
  const st = () => app.eval(async () => (await new Promise(r => requestAnimationFrame(() => r())), { multi: window.afMulti.ids().length, sel: selection?.id || null, row: document.getElementById('v2fMulti')?.querySelector('.section-title')?.textContent || null, head: document.body.classList.contains('v2f-multi-head') ? JSON.parse(getComputedStyle(document.body).getPropertyValue('--v2f-head-name')) : null, outlined: document.querySelectorAll('.block.v2f-multi').length, nodes: model.nodes.length, edges: model.edges.length }));
  const head = id => app.page.locator('#' + id + ' .head');

  it('Shift / Ctrl + click adds and removes; one left falls back to a normal selection; Esc clears', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => model.nodes.map(n => n.id));
    await head(ids[0]).click();
    await head(ids[1]).click({ modifiers: ['Shift'] });
    expect(await st()).toMatchObject({ multi: 2, sel: null, row: '選取的方塊（2）', head: '已選取 2 個方塊', outlined: 2 });
    await head(ids[2]).click({ modifiers: ['Control'] });
    expect(await st()).toMatchObject({ multi: 3, outlined: 3 });
    await head(ids[2]).click({ modifiers: ['Control'] });
    await head(ids[1]).click({ modifiers: ['Shift'] });
    expect(await st()).toMatchObject({ multi: 0, sel: ids[0], row: null, head: null, outlined: 0 });
    await head(ids[1]).click({ modifiers: ['Shift'] });
    await app.page.keyboard.press('Escape');
    expect(await st()).toMatchObject({ multi: 0, outlined: 0, row: null });
    expect(await app.eval(() => document.getElementById('v2fViewRow') !== null)).toBe(true);
  });

  it('Shift + drag on empty canvas selects the blocks inside the box; Delete removes them in one step', async () => {
    await app.createProject('function');
    const v = await app.eval(() => { const r = document.getElementById('view').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
    const before = await st(), steps = await app.eval(() => past.length);
    await app.page.keyboard.down('Shift');
    await app.page.mouse.move(v[0] + 5, v[1] + 5); await app.page.mouse.down();
    await app.page.mouse.move(v[2] - 5, v[3] - 5, { steps: 6 }); await app.page.mouse.up();
    await app.page.keyboard.up('Shift');
    expect(await st()).toMatchObject({ multi: before.nodes, row: '選取的方塊（' + before.nodes + '）', head: '已選取 ' + before.nodes + ' 個方塊' });
    expect(await app.eval(() => document.querySelectorAll('.v2f-marquee').length)).toBe(0);
    await app.page.keyboard.press('Delete');
    expect(await st()).toMatchObject({ multi: 0, nodes: 0, edges: 0 });
    expect(await app.eval(() => past.length)).toBe(steps + 1);
    await app.eval(() => undo());
    expect((await st()).nodes).toBe(before.nodes);
  });

  it('copy and paste several blocks: the wires between them come along and the copies stay selected', async () => {
    await app.createProject('function');
    const r0 = await app.eval(() => { const [a, b] = model.nodes; window.afMulti.set([a.id, b.id], { quiet: true }); return { between: model.edges.filter(e => (e.a.node === a.id && e.b.node === b.id) || (e.a.node === b.id && e.b.node === a.id)).length, nodes: model.nodes.length, edges: model.edges.length }; });
    await app.eval(() => document.activeElement?.blur?.());
    await app.page.keyboard.press('Control+c'); await app.page.keyboard.press('Control+v');
    const r = await st();
    expect(r).toMatchObject({ multi: 2, nodes: r0.nodes + 2, edges: r0.edges + r0.between });
    expect(await app.eval(() => { const b = model.nodes.map(n => ({ ...size(n), x: n.x, y: n.y })); return b.some((a, i) => b.some((c, j) => j > i && a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h)); })).toBe(false);
    // the panel buttons
    await app.page.locator('#v2fMulti').getByRole('button', { name: '刪除' }).click();
    expect((await st()).nodes).toBe(r0.nodes);
    expect(app.errors).toEqual([]);
  });

  it('U10: the multi-select hint leaves the status bar when the multi-selection ends (Esc or a plain click)', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => model.nodes.map(n => n.id));
    const notice = () => app.eval(() => document.getElementById('notice').textContent);
    await head(ids[0]).click(); await head(ids[1]).click({ modifiers: ['Shift'] });
    expect(await notice()).toContain('Shift／Ctrl');
    await app.page.keyboard.press('Escape');
    expect(await notice()).not.toContain('Shift／Ctrl');
    await head(ids[0]).click(); await head(ids[1]).click({ modifiers: ['Shift'] });
    expect(await notice()).toContain('Shift／Ctrl');
    await head(ids[2]).click();
    expect(await notice()).not.toContain('Shift／Ctrl');
  });
});
