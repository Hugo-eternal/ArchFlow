// module: designs:schedule — SQ18 (user 2026-12-13: A): a schedule started blank had no scheduleRules, so its links never
// showed 「+N 天」 (the templates count from the start dates). Blank schedules and files without a rule now count from
// the start dates.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ18 default link-day rule', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('a blank schedule shows the days between start dates on its links', async () => {
    const r = await app.eval(async () => {
      const a = { ...scheduleTask('A', 0), timeType: 'range', startDate: '2026-03-02', endDate: '2026-03-05' }, b = { ...scheduleTask('B', 1), timeType: 'range', x: 400, startDate: '2026-03-12', endDate: '2026-03-13' };
      model.nodes.push(a, b); model.edges.push(graphEdge(a, b)); render(); commit(); await new Promise(r => setTimeout(r, 100));
      return { rules: model.scheduleRules, label: scheduleLabel(model.edges[0]), shown: [...document.querySelectorAll('.graph-time-label text')].map(t => t.textContent) };
    });
    expect(r.rules).toEqual({ endpoint: 'start', count: 'difference' });
    expect(r.label).toBe('10 天');
    expect(r.shown).toEqual(['+10 天']);
  });

  it('a file without a rule, or with an unchosen one, counts from the start dates', async () => {
    const r = await app.eval(() => {
      const raw = { nodes: [{ id: 'a', title: 'A', timeType: 'range', startDate: '2026-03-02', endDate: '2026-03-05', x: 0, y: 0 }, { id: 'b', title: 'B', timeType: 'range', startDate: '2026-03-09', endDate: '2026-03-10', x: 300, y: 0 }], edges: [{ id: 'e', a: { node: 'a' }, b: { node: 'b' } }] };
      return [afScheduleValidate(raw).scheduleRules.endpoint, afScheduleValidate({ ...raw, scheduleRules: { endpoint: 'pending', count: 'pending' } }).scheduleRules.endpoint, afScheduleValidate({ ...raw, scheduleRules: { endpoint: 'end' } }).scheduleRules.endpoint];
    });
    expect(r).toEqual(['start', 'start', 'end']);
  });
});
