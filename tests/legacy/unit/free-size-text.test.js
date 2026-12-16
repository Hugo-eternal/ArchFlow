// module: designs:function — v2-fix AR12 (architecture re-audit 2026-12-16): a free-size block shrunk with its corner to
// two grid cells (20 px wide) kept the head's 16 px side padding, so the name stuck out past the block's right edge. Narrow
// free blocks now shrink that padding and clip the name inside the block; from 72 px up nothing changes.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('free-size block name stays inside the block (AR12)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('the head fits the block at 20, 40, 72 and 260 px; the padding is unchanged from 72 px', async () => {
    const r = await app.eval(async () => {
      document.getElementById('add').click(); const n = model.nodes.at(-1); n.afFree = true;
      const out = {};
      for (const w of [20, 40, 72, 260]) {
        n.w = w; n.h = 80; render(); await new Promise(r => setTimeout(r, 50));
        const el = document.getElementById(n.id), b = el.getBoundingClientRect(), head = el.querySelector(':scope > .head'), h = head.getBoundingClientRect();
        out[w] = { inside: h.left >= b.left - 0.5 && h.right <= b.right + 0.5, pad: getComputedStyle(head).paddingLeft };
      }
      return out;
    });
    for (const w of [20, 40, 72, 260]) expect(r[w].inside, String(w)).toBe(true);
    expect(r[20].pad).toBe('2px');
    expect(r[72].pad).toBe('16px');
    expect(r[260].pad).toBe('16px');
    expect(app.errors).toEqual([]);
  });
});
