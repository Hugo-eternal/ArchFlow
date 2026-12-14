// module: designs:schedule — SQ38: duplicating a schedule shown in the event view opened the copy in the timeline (only
// the Gantt view was copied). The copy now opens in the view the original was in.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ38 duplicate keeps the view', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('a copy of a schedule in the event view opens in the event view', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.afScheduleView('events'); await wait(200);
      const first = currentDesign().id;
      openDesignManager('duplicate'); await wait(100); document.getElementById('designManagerForm').requestSubmit(); await wait(400);
      const copy = currentDesign();
      return { other: copy.id !== first, state: copy.state.view, shown: window.afScheduleView() };
    });
    expect(r.other).toBe(true);
    expect(r.state).toBe('events');
    expect(r.shown).toBe('events');
  });
});
