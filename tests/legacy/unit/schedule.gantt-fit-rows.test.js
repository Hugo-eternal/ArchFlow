// module: designs:schedule — SQ10: 適合畫面 in the Gantt view fits the width only, but said 「全部任務都在畫面內」 even
// when rows were below the view (35 tasks at 1440 × 900: 16 rows to scroll to). It now says to scroll down for the rest.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ10 Gantt fit with many rows', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); await app.page.setViewportSize({ width: 1366, height: 768 }); });
  afterAll(async () => { await app?.close(); });
  const fit = () => app.eval(async () => { window.afScheduleView('gantt'); await new Promise(r => setTimeout(r, 200)); window.afGanttLong.fit(); return document.getElementById('notice').textContent; });

  it('a few tasks: every task is in view', async () => {
    expect(await fit()).toMatch(/全部任務都在畫面內。$/);
  });

  it('many tasks: the message says to scroll down', async () => {
    await app.eval(() => { window.afScheduleView('timeline'); select({ type: 'node', id: model.nodes.at(-1).id }); for (let i = 0; i < 30; i++) graphAppend(); });
    expect(await fit()).toMatch(/請往下捲動看其餘的列。$/);
  });
});
