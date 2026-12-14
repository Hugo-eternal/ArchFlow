// module: designs:schedule — SQ5: two rules for a date conflict. A milestone (deadline task) due before its predecessor
// ends was not marked (issues() looked at start dates only) while 一鍵順延 counted it: the overview said both
// 「✓ 沒有日期衝突」 and 「一鍵順延，解除 1 個日期衝突」, and the Gantt chart had no red arrow. One rule now: a deadline
// task conflicts when it is due before the predecessor ends (on the same day is fine); a range task when it starts on
// or before that day.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ5 one conflict rule for milestones', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  const check = deadline => app.eval(async deadline => {
    const [, design, dev] = model.nodes;
    Object.assign(dev, { timeType: 'deadline', deadline, afMilestone: true, afStatus: 'todo' });
    render(); commit(); select(null); inspector(); await new Promise(r => setTimeout(r, 150));
    const box = document.querySelector('.af16-overview')?.textContent || '';
    return { end: design.endDate, issues: window.afScheduleIssues(dev).filter(i => i.kind === 'conflict').map(i => i.text), clear: box.includes('沒有日期衝突'), fix: !!document.querySelector('#inspector .af16-fix') };
  }, deadline);

  it('due before the predecessor ends: marked, and 一鍵順延 is offered', async () => {
    const end = await app.eval(() => model.nodes[1].endDate);
    const before = new Date(Date.parse(end) - 7 * 864e5).toISOString().slice(0, 10);
    const r = await check(before);
    expect(r.issues).toEqual(['截止日早於前置任務「設計」的結束日']);
    expect(r.clear).toBe(false);
    expect(r.fix).toBe(true);
  });

  it('due on the day the predecessor ends: no conflict either way', async () => {
    const end = await app.eval(() => model.nodes[1].endDate);
    const r = await check(end);
    expect(r.issues).toEqual([]);
    expect(r.fix).toBe(false);
  });
});
