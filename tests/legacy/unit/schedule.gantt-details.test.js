// module: designs:schedule — SQ35: Gantt details. The off-screen hint 「→ 01/01」 had no year; a file with the years
// 0000-0099 put its tasks 1900 years away in the Gantt chart (Date.UTC); a cut-off task name had no tooltip; the
// 「操作提示」 button covered the last row. (The scale buttons are one Tab stop since SQ21.)
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ35 Gantt details', () => {
  let app;
  beforeAll(async () => { app = await openApp({ now: new Date('2026-12-13T12:00:00') }); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('names have a tooltip, the scale is one Tab stop, and the last row can scroll clear of the bottom 56 px', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      while (model.nodes.length < 40) { select({ type: 'node', id: model.nodes.at(-1).id }); graphAppend(); }
      window.afScheduleView('gantt'); await wait(300);
      const box = document.querySelector('#view > .v2f-gantt');
      box.scrollTop = box.scrollHeight; await wait(100);
      const rows = [...box.querySelectorAll('.v2f-gt-names .row')], last = rows.at(-1).getBoundingClientRect(), b = box.getBoundingClientRect();
      return { titles: rows.every(r => r.querySelector('span').title === r.querySelector('span').textContent), tabs: [...box.querySelectorAll('.v2f-gt-zoom [role=radio]')].filter(x => x.tabIndex === 0).length, room: b.top + box.clientHeight - last.bottom };
    });
    expect(r.titles).toBe(true);
    expect(r.tabs).toBe(1);
    expect(r.room).toBeGreaterThanOrEqual(56);
  });

  it('a year outside this one is named, and the years 0000-0099 stay where they are', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const n = model.nodes.at(-1); Object.assign(n, { timeType: 'range', startDate: '2028-03-01', endDate: '2028-03-05' }); render(); commit(); await wait(300);
      const box = document.querySelector('#view > .v2f-gantt'); box.scrollLeft = 0; box.dispatchEvent(new Event('scroll')); await wait(200);
      const hints = [...box.querySelectorAll('.v2f-gt-off')].map(b => b.textContent);
      const day = s => Date.parse(s + 'T00:00:00Z') / 864e5;
      Object.assign(n, { startDate: '0050-03-01', endDate: '0050-03-02' });
      const span = window.afGantt.rows().flatMap(g => g.tasks).find(t => t.id === n.id).span;
      return { hints, span, y50: day('0050-03-01') };
    });
    expect(r.hints).toContain('→ 2028/03/01');
    expect(r.span[0]).toBe(r.y50);
  });
});
