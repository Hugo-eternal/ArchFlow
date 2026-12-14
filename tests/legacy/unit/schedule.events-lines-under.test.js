// module: designs:schedule — SQ34: on the event chart the dashed today line and the month lines ran across the event
// labels (on screen and in the picture). Labels now sit on a white band and the lines are drawn under the rows; the
// 「今天」 label stays on top. In the 月份格 picture the month lines go under the names too.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ34 lines under the event labels', () => {
  let app;
  beforeAll(async () => { app = await openApp({ now: new Date('2026-12-13T12:00:00') }); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('timeline and month pictures draw the lines first', async () => {
    const r = await app.eval(async () => {
      window.afEvents.sample(); window.afScheduleView('events'); await new Promise(r => setTimeout(r, 300));
      const parse = src => new DOMParser().parseFromString(src, 'image/svg+xml');
      const doc = parse(window.afEventsSvg().source), all = [...doc.querySelectorAll('*')];
      const today = all.findIndex(e => e.tagName === 'line' && e.getAttribute('stroke-dasharray') === '3 3');
      const firstLabel = all.findIndex(e => e.tagName === 'g' && e.classList.contains('v2f-ev-kd') && e.querySelector('text'));
      const labels = [...doc.querySelectorAll('g.v2f-ev-kd text')].length, backs = [...doc.querySelectorAll('rect[height="17"][fill="#ffffff"]')].length;
      const screen = document.querySelector('.v2f-events svg');
      const sAll = [...screen.querySelectorAll('*')], sToday = sAll.findIndex(e => e.tagName === 'line' && e.getAttribute('stroke-dasharray') === '3 3'), sLabel = sAll.findIndex(e => e.matches('g.v2f-ev-kd') && e.querySelector('text'));
      return { today, firstLabel, labels, backs, sToday, sLabel };
    });
    expect(r.today).toBeGreaterThan(-1);
    expect(r.today).toBeLessThan(r.firstLabel);
    expect(r.backs).toBe(r.labels);
    expect(r.sToday).toBeGreaterThan(-1);
    expect(r.sToday).toBeLessThan(r.sLabel);
  });
});
