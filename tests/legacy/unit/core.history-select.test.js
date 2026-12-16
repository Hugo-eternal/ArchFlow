// module: core — v2-fix AR11 (architecture re-audit 2026-12-16): undo / redo always cleared the selection, so
// arrow → undo → arrow went nowhere (the inspector emptied). A selected block, wire, branch point or text box that is still
// in the restored diagram stays selected; one that is gone is let go.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('undo / redo keep the selection (AR11)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('arrow, undo, arrow moves the same block; a wire stays selected; a block undone away is let go', async () => {
    const page = app.page;
    const id = await app.eval(() => { const n = model.nodes[0]; select({ type: 'node', id: n.id }); document.activeElement?.blur(); return n.id; });
    const x = () => app.eval(id => model.nodes.find(n => n.id === id).x, id);
    const x0 = await x();
    await page.keyboard.press('ArrowRight');
    expect(await x()).toBeGreaterThan(x0);
    await app.eval(() => undo());
    expect(await app.eval(() => selection?.id)).toBe(id);
    expect(await x()).toBe(x0);
    await page.keyboard.press('ArrowRight');
    expect(await x()).toBeGreaterThan(x0);
    await app.eval(() => redo());
    expect(await app.eval(() => selection?.id)).toBe(id);
    // a wire
    const wire = await app.eval(() => { const e = model.edges[0]; select({ type: 'edge', id: e.id }); e.name = 'NET1'; render(); commit(); undo(); return { sel: selection, id: e.id }; });
    expect(wire.sel).toEqual({ type: 'edge', id: wire.id });
    // a block that the undo removes is not kept
    const gone = await app.eval(() => { select(null); document.getElementById('add').click(); const n = model.nodes.at(-1); select({ type: 'node', id: n.id }); undo(); return selection; });
    expect(gone).toBe(null);
    expect(app.errors).toEqual([]);
  });
});
