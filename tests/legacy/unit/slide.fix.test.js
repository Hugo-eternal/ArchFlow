// module: export — v2-fix SF5 (user 2026-12-02: designs come out too small on slides): 調到投影片可讀 compacts the
// blocks and the blank between them when the drawing overflows the actual-size slide frame, then enlarges text still
// under 12 pt only if the drawing keeps fitting; one undo step; nothing to do → says so. Default type sizes unchanged.
// CR1 (code review 2026-12-03): still one undo step, and still reported, when the undo history is full (80 steps).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

for (const locale of ['zh-Hant', 'en']) {
  describe(`slide-readable in one click (SF5, ${locale})`, () => {
    let app;
    beforeAll(async () => { app = await openApp({ locale }); await app.createProject('function', { examples: true }); });
    afterAll(async () => { await app?.close(); });

    it('the starter spread out overflows the 16:9 frame; one click makes it fit at 1:1 with text ≥ 12 pt; one undo step back', async () => {
      const r = await app.eval(async () => {
        // EX1: the starter fits a slide as it comes, so spread it out first
        for (const n of model.nodes) { n.x = n.x * 2.4; n.y = n.y * 2.4; } for (const e of model.edges) e.manual = null; render(); commit();
        select(null); window.afSlide.set({ on: true }); await new Promise(res => setTimeout(res, 100));
        const a = window.afSlide.draw(), theme = JSON.stringify(diagramTheme()), steps = past.length, before = JSON.stringify(model.nodes.map(n => [n.x, n.y, n.w, n.h]));
        const btn = !!document.getElementById('v2fSlideFix'); window.afSlide.fix(); await new Promise(res => setTimeout(res, 100));
        const b = window.afSlide.draw(), note = document.getElementById('notice').textContent, added = past.length - steps;
        undo(); await new Promise(res => setTimeout(res, 300));
        return { btn, a: [a.over, a.pt], b: [b.over, b.pt], note, added, undone: JSON.stringify(model.nodes.map(n => [n.x, n.y, n.w, n.h])) === before, theme: JSON.stringify(diagramTheme()) === theme };
      });
      expect(r.btn).toBe(true);
      expect(r.a[0]).toBeLessThan(1);
      expect(r.b[0]).toBeGreaterThanOrEqual(0.999);
      expect(r.b[1]).toBeGreaterThanOrEqual(12);
      expect(r.added).toBe(1);
      expect(r.undone).toBe(true);
      expect(r.theme).toBe(true);
      expect(r.note).toMatch(locale === 'en' ? /Slide-readable: smallest text/ : /投影片可讀：最小字/);
    });

    it('when it is already readable, a click changes nothing and says so', async () => {
      const r = await app.eval(async () => { window.afSlide.fix(); await new Promise(res => setTimeout(res, 50)); const n = past.length; window.afSlide.fix();
        return { steps: past.length - n, note: document.getElementById('notice').textContent }; });
      expect(r.steps).toBe(0);
      expect(r.note).toMatch(locale === 'en' ? /Already readable/ : /已經是投影片上可讀/);
    });

    it('a drawing far too wide still fits better and the message says what else to do', async () => {
      const r = await app.eval(async () => {
        const base = model.nodes[0], low = Math.max(...model.nodes.map(n => n.y + size(n).h)) + 200; for (let i = 0; i < 6; i++) { const m = JSON.parse(JSON.stringify(base)); m.id = 'wide' + i; m.ports = []; m.x = base.x + i * 600; m.y = low; model.nodes.push(m); } render(); commit(); /* a row of blocks far apart below the drawing */
        const a = window.afSlide.draw(); window.afSlide.fix(); await new Promise(res => setTimeout(res, 100)); const b = window.afSlide.draw();
        return { a: a.over, b: b.over, note: document.getElementById('notice').textContent };
      });
      expect(r.b).toBeGreaterThan(r.a);
      expect(r.b).toBeLessThan(1);
      expect(r.note).toMatch(locale === 'en' ? /split the drawing/ : /拆成兩張圖/);
      expect(app.errors).toEqual([]);
    });
  });
}

describe('slide-readable with a full undo history (CR1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('the history at its 80-step cap: the change is reported and one undo brings the drawing back', async () => {
    const r = await app.eval(async () => {
      for (const n of model.nodes) { n.x = n.x * 2.4; n.y = n.y * 2.4; } for (const e of model.edges) e.manual = null; render(); commit();
      for (let i = 0; i < 90; i++) { model.nodes[0].x += 10; commit(); } for (let i = 0; i < 90; i++) { model.nodes[0].x -= 10; commit(); }
      select(null); window.afSlide.set({ on: true }); await new Promise(res => setTimeout(res, 100));
      const full = past.length, shot = () => JSON.stringify(model.nodes.map(n => [n.x, n.y, n.w, n.h])), before = shot();
      window.afSlide.fix(); await new Promise(res => setTimeout(res, 100));
      const note = document.getElementById('notice').textContent, changed = shot() !== before, fits = window.afSlide.draw().over;
      undo(); await new Promise(res => setTimeout(res, 300));
      return { full, note, changed, fits, undone: shot() === before };
    });
    expect(r.full).toBe(80);
    expect(r.changed).toBe(true);
    expect(r.fits).toBeGreaterThanOrEqual(0.999);
    expect(r.note).toMatch(/投影片可讀：最小字/);
    expect(r.undone).toBe(true);
    expect(app.errors).toEqual([]);
  });
});
