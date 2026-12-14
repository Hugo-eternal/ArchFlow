// module: designs:schedule — SQ32: deleting a task shows the notice with 「復原」, deleting a key date only wrote the
// status line. A deleted key date now gets the same notice, and its 「復原」 brings the key date back.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ32 undo notice for a deleted key date', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('Delete shows 「復原」 and it restores the key date', async () => {
    await app.eval(async () => { select(null); const id = window.afKeyDates.add({ title: 'Gate', date: model.nodes[1].endDate }); window.afKeyDateEdit.select(id); await new Promise(r => setTimeout(r, 200)); document.activeElement?.blur?.(); });
    await app.page.keyboard.press('Delete');
    const toast = await app.eval(() => [...document.querySelectorAll('.af2-toast')].map(t => t.innerText.replace(/\s+/g, ' ').trim()));
    expect(toast).toContain('已刪除 1 個關鍵日期 復原');
    expect(await app.eval(() => (model.keyDates || []).length)).toBe(0);
    await app.page.locator('.af2-toast.v2f-toast .af2-toast-action').click();
    await app.page.waitForTimeout(300);
    expect(await app.eval(() => (model.keyDates || []).map(k => k.title))).toEqual(['Gate']);
    expect(await app.eval(() => document.querySelectorAll('.af2-toast.v2f-toast[data-state=open]').length)).toBe(0);
  });
});
