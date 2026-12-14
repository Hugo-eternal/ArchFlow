// module: designs:schedule — SQ2: with 依日期比例 on, a plan whose tasks are a few days apart (40 px a day) and that
// spans about 7 years put tasks past x = 100000, which the file check rejected: the project could not be opened again
// (autosave restore neither). The days now fit in 80000 px, and opening clamps x / y (laid out again from the dates)
// instead of rejecting the file.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ2 date scale over many years', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  const layout = (s1, s2) => app.eval(([s1, s2]) => {
    while (model.nodes.length < 3) graphAppend();
    const [a, b, c] = model.nodes, next = new Date(Date.parse(s1) + 864e5).toISOString().slice(0, 10);
    Object.assign(a, { timeType: 'range', startDate: s1, endDate: s1 });
    Object.assign(b, { timeType: 'range', startDate: next, endDate: next });
    Object.assign(c, { timeType: 'range', startDate: s2, endDate: s2 });
    model.afDateScale = true; render(); commit();
    const xs = model.nodes.map(n => n.x);
    let opened = true; try { validateDiagram(JSON.parse(JSON.stringify(model))); } catch { opened = false; }
    return { xs, opened };
  }, [s1, s2]);

  it('7 years of tasks a day apart stay within 100000 and open again', async () => {
    const r = await layout('2026-01-05', '2033-03-01');
    expect(Math.max(...r.xs.map(Math.abs))).toBeLessThanOrEqual(100000);
    expect(r.xs[0]).toBeLessThan(r.xs[1]);
    expect(r.xs[1]).toBeLessThan(r.xs[2]);
    expect(r.opened).toBe(true);
  });

  it('the whole allowed date range (2016-2036) opens again', async () => {
    const r = await layout('2016-01-01', '2036-12-31');
    expect(Math.max(...r.xs.map(Math.abs))).toBeLessThanOrEqual(100000);
    expect(r.opened).toBe(true);
  });

  it('a file with a task far away opens (x clamped), not rejected', async () => {
    const r = await app.eval(() => { const raw = JSON.parse(JSON.stringify(model)); raw.nodes[2].x = 730590; raw.nodes[1].y = -250000; const c = validateDiagram(raw); return [c.nodes[2].x, c.nodes[1].y]; });
    expect(r).toEqual([100000, -100000]);
  });
});
