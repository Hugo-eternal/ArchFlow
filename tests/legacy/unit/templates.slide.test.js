// module: designs:function — v2-fix EX1 (user 2026-12-03: "optimise every example; the car one matters most"): each
// architecture template, in both languages, fits a 16:9 slide frame at actual size (1 px = 1 pt) with every block
// inside it, text at 13 pt or more, no overlapping blocks and every wire routed. Templates use the new block style
// (ports named outside, or on the wires for the car template; compact values).
import { describe, it, expect, afterEach } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const check = () => {
  window.afSlide.set({ on: true, ratio: '16:9' }); const d = window.afSlide.draw();
  const ns = model.nodes.map(n => ({ x: n.x, y: n.y, w: size(n).w, h: size(n).h }));
  const overlap = ns.some((p, i) => ns.some((q, j) => j > i && p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h));
  return { n: model.nodes.length, over: d.over, outside: d.outside, pt: Math.round(d.pt * 10) / 10, title: Math.round(d.titlePt), overlap, invalid: [...routes.values()].filter(r => !r.valid).length, pins: model.afPinLabels, metrics: model.afMetrics };
};

for (const locale of ['zh-Hant', 'en']) describe(`templates fit a 16:9 slide (EX1, ${locale})`, () => {
  let app;
  afterEach(async () => { await app?.close(); app = null; });
  const open = async index => {
    app = await openApp({ locale });
    return app.eval(async ([index, src]) => {
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')];
      (index === 'starter' ? choices.find(b => b.classList.contains('af16-simple')) : choices.filter(b => !b.classList.contains('af16-simple'))[index]).click();
      createWorkspaceProject('function', 'T', true);
      await new Promise(r => setTimeout(r, 400));
      return (0, eval)('(' + src + ')')();
    }, [index, check.toString()]);
  };

  for (const [name, index, n, pins] of [['starter block diagram', 'starter', 4, 'outside'], ['starter power tree', 0, 5, 'outside'], ['automotive display', 1, 10, 'hidden']]) {
    it(`${name}: whole, at 1:1, 13 pt, tidy`, async () => {
      const r = await open(index);
      expect(r).toMatchObject({ n, over: 1, outside: 0, overlap: false, invalid: 0, pins, metrics: 'compact' });
      expect(r.pt).toBeGreaterThanOrEqual(13);
      expect(r.title).toBeGreaterThanOrEqual(20);
      expect(app.errors).toEqual([]);
    });
  }
});
