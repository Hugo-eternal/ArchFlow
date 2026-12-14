// module: designs:schedule — SQ13: with 100 tasks and 100 key dates an edit took 2.7-3.8 s: the issues of every task went
// through every key date, and each of those through every task again (sorting a lane for each). One pass over the tasks
// per question now; the same tasks are warned as before.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ13 key dates with many tasks', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('100 tasks and 100 key dates: an edit stays well under a second, and the warnings are the same', async () => {
    const r = await app.eval(() => {
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      while (model.nodes.length < 100) { const p = model.nodes[Math.floor(rnd() * model.nodes.length)]; select({ type: 'node', id: p.id }); rnd() < .2 ? graphBranch() : graphAppend(); }
      const lanes = [...new Set(model.nodes.map(n => n.graphLane || 0))], heads = lanes.map(l => model.nodes.filter(n => (n.graphLane || 0) === l).sort((a, b) => (a.graphDepth || 0) - (b.graphDepth || 0))[0].id);
      model.keyDates = Array.from({ length: 100 }, (_, i) => ({ id: 'k' + i, title: 'K' + i, date: new Date(Date.UTC(2026, 11, 1 + i * 3)).toISOString().slice(0, 10), cat: 'customer', status: 'todo', was: null, scope: i % 3 ? 'all' : heads[i % heads.length], proj: '' }));
      render(); commit();
      // the warnings, worked out the slow way: task n runs across k, and k is for every task or for n's work stream
      const headOf = n => model.nodes.filter(x => (x.graphLane || 0) === (n.graphLane || 0)).sort((a, b) => (a.graphDepth || 0) - (b.graphDepth || 0))[0].id;
      const day = s => Date.parse(s + 'T00:00:00Z') / 864e5;
      const expected = model.nodes.map(n => n.timeType !== 'range' || n.afStatus === 'done' ? 0 : model.keyDates.filter(k => day(n.startDate) < day(k.date) && day(n.endDate) > day(k.date) && (k.scope === 'all' || k.scope === headOf(n))).length);
      const got = model.nodes.map(n => window.afKeyDateIssues(n).length);
      select({ type: 'node', id: model.nodes[50].id });
      // the fastest of three edits: a busy machine (the full check runs six workers) can stall any single one
      const times = []; for (let i = 0; i < 3; i++) { const t = performance.now(); model.nodes[50].title += 'x'; render(); commit(); times.push(performance.now() - t); }
      return { ms: Math.min(...times), same: JSON.stringify(got) === JSON.stringify(expected), warned: got.filter(Boolean).length };
    });
    expect(r.same).toBe(true);
    expect(r.warned).toBeGreaterThan(5);
    expect(r.ms).toBeLessThan(1000);
  });
});
