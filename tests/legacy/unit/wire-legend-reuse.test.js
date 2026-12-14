// module: designs:function — AQ29: the wire legend's "unchanged, keep it" check was glued to the end of a comment and
// never ran, so the legend was rebuilt on every draw. It is now kept while its kinds, colours, widths and language stay.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ29 wire legend', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { name: 'T', examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('a redraw keeps the same legend; a colour change rebuilds it', async () => {
    const r = await app.eval(() => {
      // two kinds on the drawing, so the legend shows
      if (new Set(model.edges.map(e => e.kind)).size < 2) { model.edges[0].kind = model.edges[0].kind === 'power' ? 'signal' : 'power'; }
      render(); commit();
      const lg = document.getElementById('v2fLegend'), first = lg?.firstElementChild;
      render(); drawEdges();
      const kept = document.getElementById('v2fLegend')?.firstElementChild === first;
      const k = model.edges[0].kind; window.afKindColors.set(k, '#123456');
      const swatch = [...document.querySelectorAll('#v2fLegend i')].map(i => i.style.background);
      undo();
      return { shown: !!lg, kept, rebuilt: swatch.includes('rgb(18, 52, 86)') };
    });
    expect(r).toEqual({ shown: true, kept: true, rebuilt: true });
  });
});
