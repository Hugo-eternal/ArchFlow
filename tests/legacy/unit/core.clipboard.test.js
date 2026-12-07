// module: core — v2-fix N2: copy, cut and paste (Ctrl/Cmd + C, X, V) for blocks, parts, text boxes
// and area frames (a frame brings the blocks inside it and the wires between them).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const overlaps = () => {
  const b = model.nodes.map(n => ({ ...size(n), x: n.x, y: n.y }));
  return b.some((a, i) => b.some((c, j) => j > i && a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h));
};

describe('copy, cut and paste (N2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });
  const key = k => app.page.keyboard.press('Control+' + k);
  const focusCanvas = () => app.eval(() => { document.activeElement?.blur?.(); });

  it('a block: copy + paste twice gives two new blocks in free space, new ids, renumbered refs, one undo step each', async () => {
    await app.createProject('function');
    const src = await app.eval(() => { const n = model.nodes[1]; n.ref = 'U2'; render(); commit(); select({ type: 'node', id: n.id }); return { id: n.id, ref: n.ref, title: n.title, count: model.nodes.length, steps: past.length }; });
    await focusCanvas();
    await key('c'); await key('v'); await key('v');
    const r = await app.eval(src => {
      const copies = model.nodes.filter(n => n.title === src.title && n.id !== src.id);
      return { count: model.nodes.length, steps: past.length - src.steps, ids: copies.map(n => n.id), refs: copies.map(n => n.ref), selected: selection?.id, portIds: copies.flatMap(n => n.ports.map(p => p.id)), srcPorts: model.nodes.find(n => n.id === src.id).ports.map(p => p.id), notice: document.getElementById('notice').textContent };
    }, src);
    expect(r.count).toBe(src.count + 2);
    expect(r.steps).toBe(2);
    expect(new Set([...r.ids, src.id]).size).toBe(3);
    expect(r.refs.every(x => x !== 'U2')).toBe(true);
    expect(new Set(r.refs).size).toBe(2);
    expect(r.selected).toBe(r.ids.at(-1));
    expect(r.portIds.some(p => r.srcPorts.includes(p))).toBe(false);
    expect(r.notice).toContain('已貼上');
    expect(await app.eval(overlaps)).toBe(false);
    await app.eval(() => undo());
    expect(await app.eval(() => model.nodes.length)).toBe(src.count + 1);
  });

  it('cut removes the block and its wires in one step; paste brings the block back', async () => {
    await app.createProject('function');
    const s = await app.eval(() => { const n = model.nodes[0]; select({ type: 'node', id: n.id }); return { id: n.id, nodes: model.nodes.length, edges: model.edges.length, wires: model.edges.filter(e => e.a.node === n.id || e.b.node === n.id).length, steps: past.length }; });
    await focusCanvas();
    await key('x');
    const cut = await app.eval(() => ({ nodes: model.nodes.length, edges: model.edges.length, steps: past.length, sel: selection }));
    expect(cut).toEqual({ nodes: s.nodes - 1, edges: s.edges - s.wires, steps: s.steps + 1, sel: null });
    await key('v');
    expect(await app.eval(() => model.nodes.length)).toBe(s.nodes);
  });

  it('an area frame: the frame, its blocks and the wires between them are pasted together', async () => {
    await app.createProject('function');
    const s = await app.eval(() => {
      const [a, b] = model.nodes, e = model.edges.find(e => (e.a.node === a.id && e.b.node === b.id) || (e.a.node === b.id && e.b.node === a.id));
      const sa = size(a), sb = size(b), x0 = Math.min(a.x, b.x) - 20, y0 = Math.min(a.y, b.y) - 40;
      model.afFrames = [{ id: 'frClip', title: '輸入級', x: x0, y: y0, w: Math.max(a.x + sa.w, b.x + sb.w) - x0 + 20, h: Math.max(a.y + sa.h, b.y + sb.h) - y0 + 20, style: 'dash', color: 'teal' }];
      select(null); render(); commit(); window.afFrames.select('frClip');
      return { nodes: model.nodes.length, edges: model.edges.length, inside: window.afFrames.members('frClip').nodes.length, wire: !!e };
    });
    await focusCanvas();
    await key('c'); await key('v');
    const r = await app.eval(() => ({ frames: model.afFrames.length, nodes: model.nodes.length, edges: model.edges.length, selected: window.afFrames.selected(), newInside: window.afFrames.members(window.afFrames.selected())?.nodes.length }));
    expect(r.frames).toBe(2);
    expect(r.nodes).toBe(s.nodes + s.inside);
    expect(r.edges).toBeGreaterThanOrEqual(s.edges + (s.wire ? 1 : 0));
    expect(r.selected).not.toBe('frClip');
    expect(r.newInside).toBe(s.inside);
    expect(await app.eval(overlaps)).toBe(false);
    // the pasted frame does not cover any block outside it
    expect(await app.eval(() => { const f = model.afFrames.at(-1), inside = new Set(window.afFrames.members(f.id).nodes.map(n => n.id)); return model.nodes.filter(n => !inside.has(n.id)).some(n => { const z = size(n); return n.x < f.x + f.w && f.x < n.x + z.w && n.y < f.y + f.h && f.y < n.y + z.h; }); })).toBe(false);
  });

  it('a text box; typing in a field keeps the normal copy and paste; nothing happens on a schedule', async () => {
    await app.createProject('function');
    const n0 = await app.eval(() => { const t = model.texts[0]; select({ type: 'text', id: t.id }); return model.texts.length; });
    await focusCanvas();
    await key('c'); await key('v');
    expect(await app.eval(() => model.texts.length)).toBe(n0 + 1);
    // a focused input: the browser handles the keys, the diagram does not change
    const nodes = await app.eval(() => { select({ type: 'node', id: model.nodes[0].id }); return model.nodes.length; });
    await app.page.locator('#inspector input[type=text]').first().focus();
    await key('c'); await key('v');
    expect(await app.eval(() => model.nodes.length)).toBe(nodes);
    await app.createProject('schedule');
    const tasks = await app.eval(() => { select({ type: 'node', id: model.nodes[0].id }); return model.nodes.length; });
    await focusCanvas();
    await key('v');
    expect(await app.eval(() => model.nodes.length)).toBe(tasks);
    expect(app.errors).toEqual([]);
  });

  it('English messages', async () => {
    const en = await openApp({ locale: 'en' });
    try {
      await en.createProject('function');
      await en.eval(() => select({ type: 'node', id: model.nodes[0].id }));
      await en.eval(() => document.activeElement?.blur?.());
      await en.page.keyboard.press('Control+c');
      expect(await en.eval(() => document.getElementById('notice').textContent)).toMatch(/^Copied 1 block\. Press Ctrl\+V to paste\./);
      await en.page.keyboard.press('Control+v');
      expect(await en.eval(() => document.getElementById('notice').textContent)).toMatch(/^Pasted 1 block; undo removes it\./);
    } finally { await en.close(); }
  });

  // N2b: cut / copy / paste buttons right after undo / redo in the toolbar
  it('toolbar buttons next to undo: order, enabled state, click copies and pastes, hidden on a schedule', async () => {
    await app.createProject('function');
    const st = () => app.eval(() => [...document.querySelectorAll('.v2f-clip')].map(b => [b.dataset.cmd, b.disabled, b.hidden]));
    const order = await app.eval(() => [...document.querySelector('.af2-cmdbar .af2-group[data-group="history"]').children].map(b => b.dataset.cmd));
    expect(order).toEqual(['undo', 'redo', 'v2fCut', 'v2fCopy', 'v2fPaste']);
    await app.eval(() => select(null));
    await app.page.mouse.click(5, 5);
    expect((await st()).map(x => x[1])).toEqual([true, true, !(await app.eval(() => window.afClipboard.has()))]);
    const id = await app.eval(() => { const n = model.nodes[0]; select({ type: 'node', id: n.id }); return n.id; });
    await app.page.locator('[data-cmd="v2fCopy"]').click();
    const n0 = await app.eval(() => model.nodes.length);
    expect((await st()).map(x => x[1])).toEqual([false, false, false]);
    await app.page.locator('[data-cmd="v2fPaste"]').click();
    expect(await app.eval(() => model.nodes.length)).toBe(n0 + 1);
    expect(await app.eval(id => selection.id !== id, id)).toBe(true);
    await app.page.locator('[data-cmd="v2fCut"]').click();
    expect(await app.eval(() => model.nodes.length)).toBe(n0);
    expect(await app.eval(() => document.querySelector('[data-cmd="v2fPaste"]').dataset.tip)).toBe('貼上（Ctrl + V）');
    await app.createProject('schedule');
    expect((await st()).every(x => x[2])).toBe(true);
    expect(app.errors).toEqual([]);
  });

  it('FB7: Ctrl+D duplicates the selection beside it in one undo step and leaves the clipboard alone', async () => {
    await app.createProject('function');
    const src = await app.eval(() => { const [a, b] = model.nodes; select({ type: 'node', id: b.id }); return { a: a.id, b: b.id, title: b.title, count: model.nodes.length, steps: past.length }; });
    await focusCanvas();
    await key('c'); // clipboard: block b
    await app.eval(id => select({ type: 'node', id }), src.a);
    const aTitle = await app.eval(id => model.nodes.find(n => n.id === id).title, src.a);
    await focusCanvas();
    await key('d');
    const r = await app.eval(src => ({ count: model.nodes.length, steps: past.length - src.steps, sel: selection?.id, overlap: (() => { const b = model.nodes.map(n => ({ ...size(n), x: n.x, y: n.y })); return b.some((p, i) => b.some((q, j) => j > i && p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h)); })() }), src);
    expect(r.count).toBe(src.count + 1);
    expect(r.steps).toBe(1);
    expect(r.sel).not.toBe(src.a);
    expect(await app.eval(id => model.nodes.find(n => n.id === id).title, r.sel)).toBe(aTitle);
    expect(r.overlap).toBe(false);
    // the clipboard still holds b: paste gives a copy of b, not of a
    await key('v');
    expect(await app.eval(() => model.nodes.find(n => n.id === selection.id).title)).toBe(src.title);
    // several blocks: Ctrl+A then Ctrl+D doubles them, wires between them too, still one step
    const before = await app.eval(() => ({ n: model.nodes.length, e: model.edges.length, steps: past.length }));
    await focusCanvas();
    await key('a'); await key('d');
    const after = await app.eval(() => ({ n: model.nodes.length, e: model.edges.length, steps: past.length, multi: window.afMulti.size() }));
    expect(after.n).toBe(before.n * 2);
    expect(after.e).toBe(before.e * 2);
    expect(after.steps - before.steps).toBe(1);
    expect(after.multi).toBe(before.n);
    expect(app.errors).toEqual([]);
  });

  it('FB7: a copy of a named block gets the next free number (MCU → MCU 2, MCU 3); unnamed blocks stay unnamed', async () => {
    await app.createProject('function');
    const id = await app.eval(() => { const n = model.nodes[0]; n.partNumber = 'MCU'; model.nodes[1].partNumber = ''; render(); commit(); select({ type: 'node', id: n.id }); return n.id; });
    await focusCanvas();
    await key('d');
    await app.eval(id => select({ type: 'node', id }), id);
    await focusCanvas();
    await key('c'); await key('v');
    const names = await app.eval(() => model.nodes.map(n => n.partNumber).filter(v => /^MCU/.test(v || '')));
    expect(names).toEqual(['MCU', 'MCU 2', 'MCU 3']);
    const blank = await app.eval(async () => { const n = model.nodes[1]; select({ type: 'node', id: n.id }); document.activeElement?.blur?.(); window.afClipboard.duplicate(); return model.nodes.find(x => x.id === selection.id).partNumber || ''; });
    expect(blank).toBe('');
    expect(app.errors).toEqual([]);
  });

  it('CR9: a number that is part of the name stays (USB 3 → USB 3 2, not USB 2); copies of a copy keep counting (MCU 2 → MCU 3)', async () => {
    await app.createProject('function');
    const dup = name => app.eval(async name => { const n = model.nodes[0]; n.partNumber = name; for (const x of model.nodes.slice(1)) x.partNumber = ''; render(); commit();
      const out = []; for (let i = 0; i < 2; i++) { select({ type: 'node', id: n.id }); document.activeElement?.blur?.(); window.afClipboard.duplicate(); out.push(model.nodes.find(x => x.id === selection.id).partNumber); }
      select(null); model.nodes = model.nodes.filter(x => !out.includes(x.partNumber)); render(); commit(); return out; }, name);
    expect(await dup('USB 3')).toEqual(['USB 3 2', 'USB 3 3']);
    expect(await dup('Rail 12')).toEqual(['Rail 12 2', 'Rail 12 3']);
    const series = await app.eval(async () => { const [a, b] = model.nodes; a.partNumber = 'MCU'; b.partNumber = 'MCU 2'; render(); commit();
      select({ type: 'node', id: b.id }); document.activeElement?.blur?.(); window.afClipboard.duplicate(); return model.nodes.find(x => x.id === selection.id).partNumber; });
    expect(series).toBe('MCU 3');
    expect(app.errors).toEqual([]);
  });
});
