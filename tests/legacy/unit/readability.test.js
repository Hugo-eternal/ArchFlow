// module: export — v2-fix plan §3.4: the readability check (export dialog) also reports wires that
// cannot avoid blocks (drawn red) and text boxes whose text overlaps another text box.
// V2.10.1 only estimated font sizes, so a diagram with red wires or stacked text passed as fine.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const spoil = () => {
  model.texts.push({ id: 'rtA1', text: 'Alpha box', x: 2000, y: 2000, w: 200, size: 16, color: '#243e5d', bold: false, italic: false },
    { id: 'rtB1', text: 'Beta box', x: 2050, y: 2005, w: 200, size: 16, color: '#243e5d', bold: false, italic: false });
  // a third block over the end pin of the first wire: that wire has no valid route
  const e = model.edges[0], other = model.nodes.find(n => n.id !== e.a.node && n.id !== e.b.node), end = fullPath(e).ps.at(-1);
  other.x = end.x - 40; other.y = end.y - 40;
  render();
  const r = readabilityReport();
  return { invalidRoutes: r.invalidRoutes, overlappingTexts: r.overlappingTexts, warning: r.warning, text: r.text };
};

describe('readability check (§3.4)', () => {
  for (const [locale, wires, texts] of [
    ['zh-Hant', '1 條線路無法避開方塊（紅色）。', '2 個文字框彼此重疊。'],
    ['en', '1 wire(s) cannot avoid blocks (red).', '2 text box(es) overlap another text box.'],
  ]) {
    describe(locale, () => {
      let app;
      beforeAll(async () => { app = await openApp({ locale }); });
      afterAll(async () => { await app?.close(); });

      it('the example (title and subtitle close together, wires routed) reports no problem', async () => {
        await app.createProject('function');
        const r = await app.eval(() => { const r = readabilityReport(); return { i: r.invalidRoutes, o: r.overlappingTexts, w: r.warning }; });
        expect(r).toEqual({ i: 0, o: 0, w: false });
      });

      it('counts red wires and overlapping text boxes and warns', async () => {
        await app.createProject('function');
        const r = await app.eval(spoil);
        expect([r.invalidRoutes, r.overlappingTexts, r.warning]).toEqual([1, 2, true]);
        expect(r.text).toContain(wires);
        expect(r.text).toContain(texts);
      });
    });
  }
});
