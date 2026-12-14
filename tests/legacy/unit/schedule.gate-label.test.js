// module: designs:schedule — SQ8: a timeline card whose task only runs across a key date was labelled 「逾期」 (the
// label knew conflict and everything else), even for a task in the future or one already done. The label now says
// 「跨關鍵日期」; and a task that is done is not warned about a key date any more (user 2026-12-13).
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ8 the card label for a key date', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('a future task across a key date says 跨關鍵日期; done, it is not warned', async () => {
    const r = await app.eval(() => {
      const n = model.nodes.at(-1), t = new Date(), iso = d => new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate() + d)).toISOString().slice(0, 10);
      Object.assign(n, { timeType: 'range', startDate: iso(400), endDate: iso(420), afStatus: 'todo' });
      model.edges = model.edges.filter(e => e.b.node !== n.id);   // no predecessor: no date conflict
      render(); commit();
      window.afKeyDates.add({ title: 'Gate', date: iso(410) });
      const label = () => document.getElementById(n.id).querySelector('.af16-warn')?.textContent ?? null;
      const future = label(), kinds = window.afScheduleIssues(n).map(i => i.kind);
      n.afStatus = 'done'; render();
      return { future, kinds, done: label(), doneKinds: window.afScheduleIssues(n).map(i => i.kind) };
    });
    expect(r).toEqual({ future: '跨關鍵日期', kinds: ['gate'], done: null, doneKinds: [] });
  });
});
