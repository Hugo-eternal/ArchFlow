// module: designs:schedule — SQ40: while nothing happened, the schedule toolbar patch (52) wrote the same data
// attributes on 新增任務／新增分支 every 0.5 s. Unchanged values are no longer written.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ40 schedule toolbar when idle', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('no attribute writes on the toolbar buttons for 1.5 s', async () => {
    const n = await app.eval(() => new Promise(done => {
      const els = ['add', 'branch'].map(c => document.querySelector(`.af2-cmdbar .af2-tool[data-cmd="${c}"]`)).filter(Boolean);
      let count = 0; const mo = new MutationObserver(ms => { count += ms.filter(m => /^data-v2f/.test(m.attributeName || '')).length; });
      for (const el of els) mo.observe(el, { attributes: true });
      setTimeout(() => { mo.disconnect(); done({ els: els.length, count }); }, 1500);
    }));
    expect(n.els).toBe(2);
    expect(n.count).toBe(0);
  });
});
