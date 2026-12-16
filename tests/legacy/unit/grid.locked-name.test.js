// module: designs:function — v2-fix AR16 (architecture re-audit 2026-12-16): a grid-size change blocked by a locked wire
// said 「線路已鎖定，無法轉換：xfho0rgb0k」, the wire's internal id. It names the wire (or its two ends) now.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('locked wire named in the grid conversion message (AR16)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the automotive example with a locked wire: the preview names it, by name or by its ends', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')];
      choices.filter(b => !b.classList.contains('af16-simple'))[1].click();
      createWorkspaceProject('function', 'T', true); await wait(400);
      const e = model.edges[2]; select({ type: 'edge', id: e.id }); await wait(200);
      document.getElementById('ggRouteLock').click(); await wait(200);
      const preview = async () => { const b = document.getElementById('gg20'); if (b) b.click(); else { document.getElementById('ggSize').value = 20; document.getElementById('ggPreview').click(); } await wait(300); const t = document.getElementById('ggError').textContent; document.getElementById('ggCancel').click(); await wait(100); return t; };
      const named = { msg: await preview(), name: e.name };
      model.edges.find(x => x.id === e.id).name = ''; render(); commit(); await wait(100);
      return { named, unnamed: await preview(), id: e.id, locked: model.edges.find(x => x.id === e.id).afGridLocked };
    });
    expect(r.locked).toBe(true);
    expect(r.named.msg).toBe('線路已鎖定，無法轉換：' + r.named.name);
    expect(r.unnamed).toMatch(/^線路已鎖定，無法轉換：.+\..+ → .+\..+$/);
    expect(r.unnamed).not.toContain(r.id);
    expect(app.errors).toEqual([]);
  });

  // v2-fix AR17: the same example without any lock cannot take a 20 grid either (blocks too close); the advice no longer
  // tells the user to release locks that do not exist
  it('AR17: with nothing locked, the advice is to spread the blocks, not to release locks', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      for (const e of model.edges) delete e.afGridLocked; render(); commit();
      const b = document.getElementById('gg20'); if (b) b.click(); else { document.getElementById('ggSize').value = 20; document.getElementById('ggPreview').click(); } await wait(300);
      const out = { error: document.getElementById('ggError').textContent, summary: document.getElementById('ggSummary').textContent, disabled: document.getElementById('ggApply').disabled };
      document.getElementById('ggCancel').click(); return out;
    });
    expect(r.disabled).toBe(true);
    expect(r.summary).toMatch(/拉開方塊/);
    expect(r.summary).not.toMatch(/鎖定/);
    expect(app.errors).toEqual([]);
  });
});
