// module: designs:schedule — SQ14: a range task with only one of its dates looked like a single day on the card and in
// the task list, was drawn as 「1 天」 in the Gantt chart, could not be dragged or moved there (→ said it had no dates),
// and was not listed under 需注意. It now shows 「日期 → ？」, is listed as missing a date (card label 缺日期), is drawn
// with 「未設結束」, and moving it in the Gantt chart fills in the missing date.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ14 a task with one date', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('shown, listed and labelled as missing its end date', async () => {
    const r = await app.eval(() => {
      const n = model.nodes[2]; n.endDate = ''; render(); commit();
      return { shown: taskVisibleDate(n), kinds: window.afScheduleIssues(n).map(i => i.text), label: document.getElementById(n.id).querySelector('.af16-warn')?.textContent };
    });
    expect(r.shown).toMatch(/^\d{4}-\d{2}-\d{2} → ？$/);
    expect(r.kinds).toContain('只有開始日，缺結束日期');
    expect(r.label).toBe('缺日期');
  });

  it('the Gantt bar says so, and → moves it with both dates set', async () => {
    const r = await app.eval(async () => {
      const n = model.nodes[2], start = n.startDate;
      window.afScheduleView('gantt'); await new Promise(r => setTimeout(r, 200));
      const bar = [...document.querySelectorAll('#view > .v2f-gantt g.v2f-gt-task')].find(g => g.dataset.id === n.id || g.getAttribute('data-node') === n.id) || document.querySelectorAll('#view > .v2f-gantt g.v2f-gt-task')[2];
      const text = bar?.textContent || '';
      select({ type: 'node', id: n.id }); document.body.focus();
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      return { text, start, after: [n.startDate, n.endDate] };
    });
    expect(r.text).toContain('未設結束');
    const next = new Date(Date.parse(r.start) + 864e5).toISOString().slice(0, 10);
    expect(r.after).toEqual([next, next]);
  });
});
