// module: core — v2-fix AR14 (architecture re-audit 2026-12-16): an edit the grid checks refuse said 「未套用：方塊不重疊」
// from the panel's X / 寬 (ggTransaction) but 「未套用，原圖已保留：方塊不重疊」 from 方塊寬度 (the commit wrapper), and the
// notice stayed after later, unrelated edits that were applied. One wording now; the next applied edit clears it.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('refused edit notice (AR14)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('both refusal paths say 未套用：…, and an applied edit afterwards clears it', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), note = () => document.getElementById('notice').textContent;
      const [a, b] = model.nodes, set = (sel, v) => { const i = document.querySelector('#inspector ' + sel); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); };
      select({ type: 'node', id: a.id }); await wait(100);
      set('#ggNodeX', b.x); set('#ggNodeY', b.y); await wait(50);                  // the panel's X / Y (ggTransaction)
      const viaTransaction = note();
      set('#ggNodeY', a.y + 10); await wait(50);                                    // an applied edit
      const afterApplied = note();
      // the commit wrapper (e.g. 方塊寬度): a block moved onto another, then commit (model is replaced on refusal: look the blocks up again)
      { const [p, q] = model.nodes; p.x = q.x; p.y = q.y; commit(); await wait(50); }
      const viaCommit = note();
      { const n = model.nodes[2]; select({ type: 'node', id: n.id }); await wait(50); set('#ggNodeY', n.y + 10); await wait(50); }
      return { viaTransaction, afterApplied, viaCommit, afterCommit: note() };
    });
    expect(r.viaTransaction).toMatch(/^未套用：/);
    expect(r.viaCommit).toMatch(/^未套用：/);
    expect(r.afterApplied).toBe('');
    expect(r.afterCommit).toBe('');
    expect(app.errors).toEqual([]);
  });
});
