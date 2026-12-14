// module: designs:schedule — SQ6: a work stream is known by its first task: its name and colour are stored on it, key
// dates limited to the stream point at it, and the Gantt chart folds branches by lane number. Deleting that task lost
// the name, left the key dates pointing at a deleted task (no warnings, while the panel showed 整張時程), and could
// fold another branch. Now the next task of the stream takes them over; with none, the key dates apply to the whole
// schedule (said in the status bar), and folded branches stay folded under their new lane numbers.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ6 deleting the first task of a work stream', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); app.page.on('dialog', d => d.accept().catch(() => {})); });   // 「刪除此任務？」
  afterAll(async () => { await app?.close(); });

  // a branch from 設計 with two tasks; the second runs across a gate limited to the branch
  const setup = () => app.eval(() => {
    select({ type: 'node', id: model.nodes[1].id }); graphBranch(); const head = model.nodes.find(n => n.id === selection.id);
    graphAppend(); const second = model.nodes.find(n => n.id === selection.id);
    head.afStream = '韌體'; head.branchColor = '#8A4FBF';
    Object.assign(second, { timeType: 'range', startDate: '2027-01-04', endDate: '2027-01-20' }); render(); commit();
    const gate = window.afKeyDates.add({ title: 'Gate', date: '2027-01-10', scope: head.id });
    return { head: head.id, second: second.id, gate };
  });

  it('the next task takes over the name, the colour and the key dates', async () => {
    const { head, second, gate } = await setup();
    const r = await app.eval(([head, second, gate]) => {
      select({ type: 'node', id: head }); removeSelection();
      const n = model.nodes.find(x => x.id === second), k = model.keyDates.find(x => x.id === gate);
      return { stream: n.afStream, color: n.branchColor, scope: k.scope === second, warned: window.afKeyDateIssues(n).length };
    }, [head, second, gate]);
    expect(r).toEqual({ stream: '韌體', color: '#8A4FBF', scope: true, warned: 1 });
    await app.eval(() => undo());
  });

  it('a stream that is gone: its key dates apply to the whole schedule, and the status bar says so', async () => {
    const r = await app.eval(async () => {
      const k = model.keyDates.at(-1), sc = model.nodes.find(n => n.id === k.scope);
      const tail = model.edges.filter(e => e.a.node === sc.id).map(e => e.b.node);
      for (const id of [sc.id, ...tail]) { select({ type: 'node', id }); removeSelection(); }
      await new Promise(r => setTimeout(r, 50));
      return { scope: k.scope && model.keyDates.at(-1).scope, notice: document.getElementById('notice').textContent };
    });
    expect(r.scope).toBe('all');
    expect(r.notice).toBe('這條工作流已刪除，原本只套用在它的 1 個關鍵日期改為套用到整張時程。');
  });

  it('a folded branch stays folded when an earlier branch is deleted; a deleted folded branch is no longer folded', async () => {
    const r = await app.eval(async () => {
      const tick = () => new Promise(r => setTimeout(r, 20));
      select({ type: 'node', id: model.nodes[1].id }); graphBranch(); const a = selection.id;
      select({ type: 'node', id: model.nodes[3].id }); graphBranch(); const b = selection.id;
      const lane = id => model.nodes.find(n => n.id === id).graphLane;
      window.afGanttSettings({ collapsed: [lane(b)] });
      select({ type: 'node', id: a }); removeSelection(); await tick();
      const keep = window.afGanttSettings().collapsed.includes(lane(b));
      select({ type: 'node', id: b }); removeSelection(); await tick();
      return { keep, after: window.afGanttSettings().collapsed };
    });
    expect(r).toEqual({ keep: true, after: [] });
  });
});
