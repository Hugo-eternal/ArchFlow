// module: designs:schedule — SQ4: 一鍵順延 moved every date of a range task, and an empty end date became a day in 1970
// (iso(null + delta)); tasks appended after it then started in 1970 too. Only the dates that are set move now.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ4 shifting a task with an empty end date', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('the start date moves and the empty end date stays empty', async () => {
    const r = await app.eval(async () => {
      const [, design, dev] = model.nodes;
      Object.assign(dev, { timeType: 'range', endDate: '' });
      dev.startDate = design.endDate;   // starts on the day 設計 ends: a conflict
      render(); commit(); select(null); inspector();
      await new Promise(r => setTimeout(r, 200));
      document.querySelector('#inspector .af16-fix').click();
      await new Promise(r => setTimeout(r, 200));
      return { start: dev.startDate, end: dev.endDate, after: design.endDate, years: model.nodes.flatMap(n => [n.startDate, n.endDate, n.deadline]).filter(Boolean).map(d => +d.slice(0, 4)) };
    });
    expect(r.end).toBe('');
    expect(r.start > r.after).toBe(true);
    expect(Math.min(...r.years)).toBeGreaterThan(2000);
  });
});
