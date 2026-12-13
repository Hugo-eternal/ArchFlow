// module: designs:schedule — SQ25: the schedule templates are moved by whole weeks to today, to the nearest week
// (Math.round). On some weekdays a brand-new template had a task already overdue (工程變更流程 on Friday and Saturday)
// or a task 「進行中」 that only started the next day (Sunday). Of the week before and after, the one that fits today
// better is taken, and a status that still contradicts today follows the dates. A task added after one that ended in
// the past starts today instead of being overdue at once.
import { describe, it, expect } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const check = () => {
  const t = new Date(), today = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5, day = s => Date.parse(s + 'T00:00:00Z') / 864e5;
  const out = [];
  for (const v of ['simple', 'product', 'eco']) {
    window.afTemplateMode = v === 'simple' ? 'simple' : 'full';
    const box = document.createElement('div'); box.className = 'af-template-choices';
    for (let i = 0; i < 2; i++) { const b = document.createElement('button'); b.className = 'af-template-choice'; b.setAttribute('aria-pressed', String(i === (v === 'eco' ? 1 : 0))); box.append(b); }
    document.body.prepend(box);
    const ex = scheduleExample(); box.remove();
    const saved = [model.nodes, model.edges]; model.nodes = ex.nodes; model.edges = ex.edges;
    for (const n of ex.nodes) {
      const bad = window.afScheduleIssues(n).filter(i => i.kind === 'overdue').length || (n.afStatus === 'doing' && day(n.startDate) > today) || (n.afStatus === 'done' && day(n.endDate) >= today);
      if (bad) out.push(v + ' ' + t.getDay() + ' ' + n.title + ' ' + n.afStatus + ' ' + n.startDate + '..' + n.endDate);
    }
    [model.nodes, model.edges] = saved;
  }
  return out;
};

describe('SQ25 schedule templates and today', () => {
  for (let d = 13; d <= 19; d++) it(`every template fits today on 2026-12-${d}`, async () => {
    const app = await openApp({ now: new Date(`2026-12-${d}T12:00:00`) });
    try { await app.createProject('schedule', { examples: false }); expect(await app.eval(check)).toEqual([]); }
    finally { await app.close(); }
  });

  it('a task added after one that ended in the past starts today', async () => {
    const app = await openApp({ now: new Date('2026-12-16T12:00:00') });
    try {
      await app.createProject('schedule');
      const r = await app.eval(() => {
        const first = model.nodes[0]; first.startDate = '2026-11-02'; first.endDate = '2026-11-06'; first.afStatus = 'done';
        model.edges = model.edges.filter(e => e.a.node !== first.id); render(); commit();
        select({ type: 'node', id: first.id }); graphAppend();
        const n = model.nodes.find(x => x.id === selection.id);
        return { start: n.startDate, overdue: window.afScheduleIssues(n).some(i => i.kind === 'overdue') };
      });
      expect(r).toEqual({ start: '2026-12-16', overdue: false });
    } finally { await app.close(); }
  });
});
