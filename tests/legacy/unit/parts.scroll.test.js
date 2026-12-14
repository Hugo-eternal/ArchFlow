// module: shell — v2-fix E7: the parts panel stays inside the window; the list scrolls, the search stays on top.
// V2.10.1: on a window 800 px high the panel ran ~300 px past the bottom with no scrollbar.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('parts panel scrolls (E7)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.page.setViewportSize({ width: 1400, height: 700 }); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('fits in the window and the list scrolls to the last part', async () => {
    const r = await app.eval(async () => {
      document.querySelector('[data-cmd="parts"]').click(); await new Promise(r => setTimeout(r, 400));
      const p = document.querySelector('.af2-parts'), g = p.querySelector('.af2-parts-grid'), s = p.querySelector('.af2-parts-search');
      const before = { bottom: p.getBoundingClientRect().bottom, scroll: g.scrollHeight > g.clientHeight, overflow: getComputedStyle(g).overflowY };
      g.scrollTop = g.scrollHeight; await new Promise(r => setTimeout(r, 50));
      const last = [...g.querySelectorAll('[role=option]')].at(-1).getBoundingClientRect(), gb = g.getBoundingClientRect();
      return { ...before, inner: innerHeight, lastVisible: last.bottom <= gb.bottom + 1, searchTop: Math.round(s.getBoundingClientRect().top - p.getBoundingClientRect().top) };
    });
    expect(r.bottom).toBeLessThanOrEqual(r.inner);
    expect(r).toMatchObject({ scroll: true, overflow: 'auto', lastVisible: true });
    expect(r.searchTop).toBeLessThan(5);
  });

  // AQ30: the panel's top was re-measured on every style change anywhere in the document (each drag step, each pan, each
  // redraw), forcing a layout. It is now measured only when the panel itself appears or changes.
  it('AQ30: redraws do not re-measure the panel; moving or reopening it does', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      if (!document.querySelector('.af2-parts')) { document.querySelector('[data-cmd="parts"]').click(); await wait(400); }
      let p = document.querySelector('.af2-parts'), n = 0; const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetTop');
      Object.defineProperty(p, 'offsetTop', { configurable: true, get() { n++; return desc.get.call(this); } });
      const own = p.getBoundingClientRect.bind(p); p.getBoundingClientRect = () => { n++; return own(); };
      for (let i = 0; i < 20; i++) { render(); camera.x += 3; applyCamera(); await wait(0); }
      const redraws = n; delete p.offsetTop; delete p.getBoundingClientRect;
      p.style.top = '160px'; await wait(50);
      const moved = p.style.getPropertyValue('--v2f-parts-top');
      document.querySelector('[data-cmd="parts"]').click(); await wait(300);
      const closed = !document.querySelector('.af2-parts');
      document.querySelector('[data-cmd="parts"]').click(); await wait(400);
      p = document.querySelector('.af2-parts');
      return { redraws, moved, closed, reopened: p && p.style.getPropertyValue('--v2f-parts-top') === Math.max(0, Math.round(p.offsetTop)) + 'px' };
    });
    expect(r.redraws).toBe(0);
    expect(r.moved).toBe('160px');
    expect(r.reopened).toBe(true);
  });
});
