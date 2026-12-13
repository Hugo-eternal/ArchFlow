// module: designs:schedule — SQ23: in English the Gantt scale buttons always wrapped (Da/y, We/ek); at 1024 px wide they
// went one letter per line and ran over the 「Main line」 row. They now read D / W / M / Q (the full name is the button's
// name and tooltip) on one line.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ23 English Gantt scale buttons', () => {
  let app;
  beforeAll(async () => { app = await openApp({ locale: 'en' }); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  for (const w of [1024, 1440]) it(`one line each at ${w} px`, async () => {
    await app.page.setViewportSize({ width: w, height: 800 });
    const r = await app.eval(async () => {
      window.afScheduleView('gantt'); await new Promise(r => setTimeout(r, 250)); window.afGantt.draw();
      const bs = [...document.querySelectorAll('#view > .v2f-gantt .v2f-gt-zoom [role=radio]')], corner = document.querySelector('#view > .v2f-gantt .v2f-gt-corner').getBoundingClientRect();
      const lines = b => { const r = document.createRange(); r.selectNodeContents(b); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; };
      return { text: bs.map(b => b.textContent), names: bs.map(b => b.getAttribute('aria-label')), lines: bs.map(lines), inside: bs.every(b => b.getBoundingClientRect().right <= corner.right + 0.5) };
    });
    expect(r.text).toEqual(['D', 'W', 'M', 'Q']);
    expect(r.names).toEqual(['Day', 'Week', 'Month', 'Quarter']);
    expect(r.lines).toEqual([1, 1, 1, 1]);
    expect(r.inside).toBe(true);
  });
});
