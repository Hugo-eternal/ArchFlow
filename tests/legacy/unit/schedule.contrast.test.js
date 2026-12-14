// module: designs:schedule — SQ33: the link-days popover (3.76:1, its hint 2.85:1 at 10 px in another font), done
// events (opacity 0.5, 3.25:1) and the Gantt dates on shaded bands (4.35:1) were below 4.5:1. All reach 4.5:1 now.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// the contrast of every visible text under root, against the colours behind it (opacity included); SVG text uses fill
const probe = () => {
  window.__contrast = root => {
    const rgb = s => { const m = (s.match(/[\d.]+/g) || ['0', '0', '0']).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
    const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
    const bg = el => { const o = []; for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.a > 0) { o.push(c); if (c.a >= 1) break; } } let r = { r: 255, g: 255, b: 255 }; for (const c of o.reverse()) r = { r: c.r * c.a + r.r * (1 - c.a), g: c.g * c.a + r.g * (1 - c.a), b: c.b * c.a + r.b * (1 - c.a) }; return r; };
    const out = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const t = n.nodeValue.trim(), el = n.parentElement; if (!t || !el.getClientRects().length || el.closest('title')) continue;
      const cs = getComputedStyle(el); let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      const fg = rgb(el instanceof SVGElement ? cs.fill : cs.color), b = bg(el), k = op * fg.a;
      const f = { r: fg.r * k + b.r * (1 - k), g: fg.g * k + b.g * (1 - k), b: fg.b * k + b.b * (1 - k) }, x = lum(f), y = lum(b);
      out.push([t.slice(0, 20), Math.round((Math.max(x, y) + .05) / (Math.min(x, y) + .05) * 100) / 100, cs.fontSize]);
    }
    return out;
  };
};

describe('SQ33 schedule contrast', () => {
  let app;
  beforeAll(async () => { app = await openApp({ now: new Date('2026-12-13T12:00:00') }); await app.createProject('schedule'); await app.eval(probe); });
  afterAll(async () => { await app?.close(); });

  it('the link-days popover', async () => {
    const r = await app.eval(async () => { let ed = null; for (let i = 0; i < 20 && !ed; i++) { openInlineTime(model.edges[1].id); await new Promise(r => setTimeout(r, 100)); ed = document.querySelector('.inline-time-editor'); } const out = window.__contrast(ed); const font = getComputedStyle(ed).fontFamily; closeInlineTime(); return { out, font }; });
    expect(r.out.length).toBeGreaterThan(3);
    expect(r.out.filter(x => x[1] < 4.5)).toEqual([]);
    expect(r.out.filter(x => parseFloat(x[2]) < 11)).toEqual([]);
    expect(r.font).toMatch(/Source Han Sans|Noto Sans/);
  });

  it('done events and the Gantt dates', async () => {
    const r = await app.eval(async () => {
      const wait = () => new Promise(r => setTimeout(r, 300));
      window.afScheduleView('gantt'); await wait();
      const dates = [...document.querySelectorAll('.v2f-gantt .v2f-gt-head text')].map(t => t.getAttribute('fill'));
      window.afEvents.sample(); window.afScheduleView('events'); await wait();
      const ev = window.__contrast(document.querySelector('.v2f-events'));
      window.afScheduleView('timeline'); await wait();
      return { dates, low: ev.filter(x => x[1] < 4.5), done: document.querySelectorAll('.v2f-events .done').length };
    });
    expect(r.dates).not.toContain('#607386');
    expect(r.low).toEqual([]);
  });
});
