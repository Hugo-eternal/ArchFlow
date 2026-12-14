// module: designs:flowchart — FQ18 (flowchart audit 2026-12-14; user: A): 整理版面 placed only the steps; notes and
// pictures stayed where they were, so a step could land on a note. They now keep their offset from the nearest step.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('FQ18 notes follow their step on 整理版面', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('flowchart', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('a note beside a step moves with it and nothing overlaps', async () => {
    const fl = app.page.frame({ name: 'af2-flow-frame' });
    await fl.waitForFunction(() => !!window.afFlowApi);
    const id = await app.eval(() => activeDesignId);
    const N = (id, type, x, y, w, h) => ({ id, type, text: id, x, y, w, h });
    await fl.evaluate(([id, nodes]) => window.afFlowApi.load(id, { title: 't', lanes: [], nodes,
      edges: [{ id: '1', from: 's', to: 'a' }, { id: '2', from: 'a', to: 'b' }, { id: '3', from: 'b', to: 't' }] }),
    [id, [N('s', 'terminator', 500, 0, 140, 40), N('a', 'process', 500, 300, 160, 60), N('b', 'process', 500, 600, 160, 60), N('t', 'terminator', 500, 900, 140, 40), N('note', 'note', 700, 300, 180, 60)]]);
    await fl.waitForFunction(() => window.__flow.doc().nodes.length === 5);
    await fl.evaluate(() => [...document.querySelectorAll('.fl-bar button')].find(b => /整理版面/.test(b.textContent)).click());
    await fl.waitForFunction(() => window.__flow.doc().nodes.find(n => n.id === 'a').y !== 300);
    const d = await fl.evaluate(() => Object.fromEntries(window.__flow.doc().nodes.map(n => [n.id, n])));
    expect([d.note.x - d.a.x, d.note.y - d.a.y]).toEqual([200, 0]);         // was left at 700,300
    const ids = Object.keys(d), over = [];
    for (const p of ids) for (const q of ids) if (p < q) { const A = d[p], B = d[q]; if (A.x < B.x + B.w && A.x + A.w > B.x && A.y < B.y + B.h && A.y + A.h > B.y) over.push(p + '/' + q); }
    expect(over).toEqual([]);
  });
});
