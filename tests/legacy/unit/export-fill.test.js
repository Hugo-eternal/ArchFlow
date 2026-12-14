// module: designs:function — AQ22 (user 2026-12-13: A): a page export (e.g. PPT 2560 × 1440, 「放滿」) fitted the drawing
// with its 48-unit white border and a 3 % page margin on top, so the car template used about 79 % of the page width and
// its smallest text came out at 11.1 pt (13.0 with the slide frame). The page now fits what is drawn; nothing is cut off.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ22 page export fits the content', () => {
  let app;
  beforeAll(async () => {
    app = await openApp();
    await app.eval(async () => {
      [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'))[1].click();
      createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 400));
    });
  });
  afterAll(async () => { await app?.close(); });

  it('2560 × 1440: a larger scale than fitting the bordered drawing, and the content stays on the page', async () => {
    const r = await app.eval(() => {
      const page = document.getElementById('exportPage'); page.value = '2560x1440';
      const native = exportSvgDocument(false), [, , vw, vh] = native.source.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
      const W = 2560, H = 1440, m = Math.round(Math.min(W, H) * .03), old = Math.min((W - 2 * m) / vw, (H - 2 * m) / vh, 3);
      const out = pageExportDocument(false);
      const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-100000px;top:0';
      host.innerHTML = out.source; document.body.append(host);
      // the content, without the drawing's own white background (it covers the old border; white on the white page)
      const g = host.querySelector('svg > g'), ctm = g.transform.baseVal.consolidate()?.matrix;
      let l = Infinity, t = Infinity, rr = -Infinity, bb = -Infinity;
      for (const c of g.children) { if (c.tagName === 'rect' && c.getAttribute('fill') === '#ffffff' && Math.abs(Number(c.getAttribute('width')) - vw) < 1) continue; const x = c.getBBox(); if (!x.width && !x.height) continue; l = Math.min(l, x.x); t = Math.min(t, x.y); rr = Math.max(rr, x.x + x.width); bb = Math.max(bb, x.y + x.height); }
      const b = { x: l, y: t, width: rr - l, height: bb - t };
      const box = ctm ? { l: b.x * ctm.a + ctm.e, t: b.y * ctm.d + ctm.f, r: (b.x + b.width) * ctm.a + ctm.e, b: (b.y + b.height) * ctm.d + ctm.f } : null;
      host.remove();
      return { old, scale: out.diagramScale, box, W, H };
    });
    expect(r.scale).toBeGreaterThan(r.old * 1.05);
    expect(r.box.l).toBeGreaterThanOrEqual(0); expect(r.box.t).toBeGreaterThanOrEqual(0);
    expect(r.box.r).toBeLessThanOrEqual(r.W); expect(r.box.b).toBeLessThanOrEqual(r.H);
    expect(app.errors).toEqual([]);
  });
});
