// module: designs:function — AQ13: a wire drawn by dragging was committed before the draw step filled in its line
// format, so the undo copy kept arrow:true without afLineFormat. Undo then redo brought that copy back: an arrowhead
// appeared, was saved as arrow:true, and vanished when the file was opened in a new session. The wire now gets its
// format when it is made.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ13 a new wire keeps its format through undo / redo', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('drawing a wire in the power view, then undo and redo, shows no arrowhead', async () => {
    await app.createProject('function', { name: 'T', examples: true });
    await app.eval(() => window.afView.switchTo('power'));
    const ends = await app.eval(() => {
      const c = el => { const q = el.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; };
      const port = (n, p) => c(document.getElementById(n.id).querySelector(`[data-port="${p.id}"]`));
      return [port(model.nodes[0], model.nodes[0].ports.at(-1)), port(model.nodes[2], model.nodes[2].ports[0])];
    });
    const m = app.page.mouse, before = await app.eval(() => model.edges.length);
    await m.move(ends[0].x, ends[0].y); await m.down();
    await m.move(ends[1].x, ends[1].y - 30, { steps: 5 }); await m.move(ends[1].x, ends[1].y, { steps: 5 }); await m.up();
    const state = () => app.eval(() => {
      const e = model.edges.at(-1), top = JSON.parse(past.at(-1)).edges.find(x => x.id === e.id);
      const wire = [...document.querySelectorAll('#edges path.wire')][model.edges.indexOf(e)];
      return { n: model.edges.length, arrow: e.arrow, fmt: !!e.afLineFormat, top: top && { arrow: top.arrow, fmt: !!top.afLineFormat }, marker: wire?.getAttribute('marker-end') || null };
    });
    const drawn = await state();
    expect(drawn).toEqual({ n: before + 1, arrow: false, fmt: true, top: { arrow: false, fmt: true }, marker: null });
    await app.eval(() => { select(null); undo(); });
    expect(await app.eval(() => model.edges.length)).toBe(before);
    await app.eval(() => redo());
    expect(await state()).toEqual(drawn);
  });
});
