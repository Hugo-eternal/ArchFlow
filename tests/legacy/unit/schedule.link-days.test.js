// module: designs:schedule — SQ9 (user 2026-12-13: A): typing days on a timeline link (「+14 天」 → 30) changed only the
// label; the dates stayed, the label looked like a computed one, and the chart's own legend (「+N 天」 is the gap between
// the start dates) was no longer true. Saving the days now moves the next task to that gap (its duration kept, one undo
// step) and the label is worked out from the dates again; only without dates is the number kept as a manual label.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ9 link days', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('30 days on a link moves the next task 30 days after the previous one, duration kept, one undo step', async () => {
    const e = await app.eval(() => { const e = model.edges[1]; return { id: e.id, b: e.b.node }; });
    const before = await app.eval(([id, b]) => { const n = model.nodes.find(x => x.id === b); openInlineTime(id); return { start: n.startDate, end: n.endDate, past: past.length }; }, [e.id, e.b]);
    const input = app.page.locator('.inline-time-editor input[type=number]');
    await input.fill('30'); await input.press('Enter');
    const r = await app.eval(([id, b]) => {
      const ed = model.edges.find(x => x.id === id), a = model.nodes.find(x => x.id === ed.a.node), n = model.nodes.find(x => x.id === b), day = s => Date.parse(s + 'T00:00:00Z') / 864e5;
      return { label: scheduleLabel(ed), mode: ed.timeMode, gap: day(n.startDate) - day(a.startDate), len: day(n.endDate) - day(n.startDate), past: past.length, notice: document.getElementById('notice').textContent };
    }, [e.id, e.b]);
    expect(r.label).toBe('30 天');
    expect(r.mode).toBe('auto');
    expect(r.gap).toBe(30);
    const day = s => Date.parse(s + 'T00:00:00Z') / 864e5;
    expect(r.len).toBe(day(before.end) - day(before.start));
    expect(r.past).toBe(before.past + 1);
    expect(r.notice).toMatch(/相隔 30 天，工期不變/);
  });
});
