// module: designs:schedule — SQ31: on a timeline card a long name ran right up to the status chip: the compact-card rule
// (gap:0) outranked the 6 px gap of a header with chips. The gap now applies.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ31 card name and chips', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('the header with chips keeps a 6 px gap', async () => {
    const r = await app.eval(async () => {
      const n = model.nodes[1]; n.title = '非常長的任務名稱用來測試標題與狀態標籤之間的距離'; n.afStatus = 'doing'; render(); commit();
      await new Promise(r => setTimeout(r, 200));
      const head = document.getElementById(n.id).querySelector('.axis-head');
      return { gap: getComputedStyle(head).columnGap, chip: !!head.querySelector('.af16-chip') };
    });
    expect(r.chip).toBe(true);
    expect(r.gap).toBe('6px');
  });
});
