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
});
