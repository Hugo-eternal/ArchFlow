// module: designs:function — v2-fix AX6 (user 2026-12-12, option (a)): 3 or more wires of one kind between the same
// two blocks are listed by the diagram check; 「合併」 makes them one wire with the total line count and the names
// joined, removes the other wires and the pins only they used, in one undo step.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('merge parallel wires (AX6)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function');
    await app.eval(async () => { const wait = ms => new Promise(r => setTimeout(r, ms));
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await wait(500); select(null); render(); await wait(1300); });
  });
  afterAll(async () => { await app?.close(); });

  it('car template: PMIC → LCD panel ×4 is listed; 合併 makes one wire with 4 lines, one undo step', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const check = document.getElementById('v2fCheck'), text = check?.textContent || '';
      const group = afParallel.groups()[0], es = group.map(id => model.edges.find(e => e.id === id)), names = es.map(e => e.name);
      const ends = [es[0].a.node, es[0].b.node], pinsBefore = ends.map(id => model.nodes.find(n => n.id === id).ports.length);
      const edgesBefore = model.edges.length, steps = past.length;
      [...check.querySelectorAll('button.v2f-check-act')].find(b => b.textContent === '合併').click(); await wait(150);
      const keep = model.edges.find(e => e.id === group[0]);
      const after = { edges: model.edges.length, lines: keep?.afLines, name: keep?.name, gone: group.slice(1).every(id => !model.edges.some(e => e.id === id)),
        pins: ends.map(id => model.nodes.find(n => n.id === id).ports.length), oneStep: past.length === steps + 1, selected: selection?.id === group[0],
        notice: document.getElementById('notice')?.textContent || '', covered: afLabelAvoid.covered().includes(group[0]),
        mark: document.querySelector(`#edges .v2f-multi[data-edge-id="${group[0]}"] text`)?.textContent, listed: afParallel.groups().length,
        dangling: model.edges.every(e => [e.a, e.b].every(r => !r.node || model.nodes.find(n => n.id === r.node)?.ports.some(p => p.id === r.port))) };
      undo(); await wait(150);
      const undone = { edges: model.edges.length, pins: ends.map(id => model.nodes.find(n => n.id === id).ports.length), listed: afParallel.groups().length };
      return { text, n: group.length, names, edgesBefore, pinsBefore, after, undone };
    });
    expect(r.text).toContain('建議');
    expect(r.text).toContain('可合併成一條的平行線');
    expect(r.text).toContain('沒有需要處理的項目');   // a suggestion, not a problem
    expect(r.text).toContain('×4');
    expect(r.n).toBe(4);
    expect(r.after).toMatchObject({ edges: r.edgesBefore - 3, lines: 4, gone: true, oneStep: true, selected: true, mark: '4', listed: 0, dangling: true });
    // on the car template the 4 names joined do not fit between PMIC and the panel: left off, named in the notice
    expect(r.after.name).toBeUndefined();
    expect(r.after.covered).toBe(false);
    expect(r.after.notice).toContain(r.names.filter(Boolean).join('/'));
    expect(r.after.pins).toEqual(r.pinsBefore.map(n => n - 3));
    expect(r.undone).toEqual({ edges: r.edgesBefore, pins: r.pinsBefore, listed: 1 });
    expect(app.errors).toEqual([]);
  });

  it('two parallel wires, or wires of different kinds, are not listed', async () => {
    const r = await app.eval(() => {
      const g = afParallel.groups()[0].map(id => model.edges.find(e => e.id === id));
      const kinds = g.map(e => e.kind); g[0].kind = 'signal'; g[1].kind = 'signal';
      const mixed = afParallel.groups().length;            // 2 signal + 2 power: neither reaches 3
      g.forEach((e, i) => { e.kind = kinds[i]; });
      return { mixed, again: afParallel.groups().length };
    });
    expect(r).toEqual({ mixed: 0, again: 1 });
  });

  it('names that fit are joined with "/" on the merged wire', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const g = afParallel.groups()[0].map(id => model.edges.find(e => e.id === id));
      // room for the joined name: move the far block 300 to the right (nothing is there in the template)
      const far = model.nodes.find(n => n.id === g[0].b.node); far.x += 300;
      g.forEach((e, i) => { e.name = 'R' + i; }); render(); await wait(100);
      afParallel.merge(g.map(e => e.id)); await wait(100);
      const keep = model.edges.find(e => e.id === g[0].id);
      const out = { name: keep.name, lines: keep.afLines };
      undo(); await wait(100);
      return out;
    });
    expect(r).toEqual({ name: 'R0/R1/R2/R3', lines: 4 });
  });
});
