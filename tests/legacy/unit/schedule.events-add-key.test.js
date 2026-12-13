// module: designs:schedule — SQ16: in the event view, A added a task that could not be seen there (one undo step, no
// word). It now adds a key date, as K does.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ16 A in the event view', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('adds a key date, not a task', async () => {
    const before = await app.eval(async () => { window.afScheduleView('events'); await new Promise(r => setTimeout(r, 200)); select(null); document.activeElement?.blur(); return { n: model.nodes.length, k: (model.keyDates || []).length }; });
    await app.page.keyboard.press('a');
    const after = await app.eval(() => ({ n: model.nodes.length, k: (model.keyDates || []).length }));
    expect(after).toEqual({ n: before.n, k: before.k + 1 });
  });
});
