// module: designs:flowchart — FQ7 (flowchart audit 2026-12-14, as PQ11): opening a file cleaned the flowchart silently in
// the shell, a chart without an edges list was replaced by an empty one, duplicate ids stayed, an id over 80 characters
// lost its links and x: 1e15 stayed. afFlowClean (patch 54g) cleans with the shell's rules first and counts every repair.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const N = (id, o = {}) => ({ id, type: 'process', text: String(id).toUpperCase(), x: 40, y: 40, w: 160, h: 60, ...o });
const E = (id, from, to, o = {}) => ({ id, from, to, label: '', ...o });
const project = flowchart => ({ version: 5, project: { name: 'P' }, activeDesignId: 'd1', designs: [{ id: 'd1', name: 'Flow', type: 'flowchart', diagram: { nodes: [], edges: [], junctions: [], flowchart }, camera: { x: 0, y: 0, z: 1 } }] });

describe('FQ7 flowchart repairs on opening a file', () => {
  let app;
  beforeAll(async () => { app = await openApp({ now: new Date('2026-12-14T10:00:00') }); await app.createProject('flowchart', { examples: true }); });
  afterAll(async () => { await app?.close(); });
  const open = async p => {
    await app.eval(() => { document.querySelector('#notice').textContent = ''; });
    app.page.once('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(p)) });
    await expect.poll(() => app.eval(() => document.querySelector('#notice')?.textContent || '')).toMatch(/已開啟/);
    return app.eval(() => ({ notice: document.querySelector('#notice').textContent, flow: model.flowchart }));
  };

  it('a saved chart (the example, and one with columns, colours, sides and labels) needs no repair', async () => {
    const r = await app.eval(() => {
      const rich = { title: 'R', lanes: [{ id: 'l1', title: 'A', w: 300 }, { id: 'l2', title: 'B', w: 260 }],
        nodes: [{ id: 'a', type: 'terminator', text: '開始', x: 40, y: 20, w: 140, h: 40, lane: 'l1', color: 'teal' }, { id: 'b', type: 'decision', text: 'OK?', x: 340, y: 120, w: 160, h: 100, lane: 'l2', color: null }, { id: 'c', type: 'note', text: 'n', x: 40, y: 300, lane: 'gone' }],
        edges: [{ id: 'e1', from: 'a', to: 'b', label: 'Y', color: 'rose', width: 'bold', fromSide: 'r', toSide: 'l', dash: true }], lineDefault: { color: 'blue' } };
      return [projectData().designs[0].diagram.flowchart, afFlowDiagram({ flowchart: rich }).flowchart].map(f => { const c = afFlowClean(JSON.parse(JSON.stringify(f))); return [c.fixed, c.skipped]; });
    });
    expect(r).toEqual([[0, 0], [0, 0]]);
  });

  it('a chart without an edges list keeps its steps', async () => {
    const r = await open(project({ title: 'T', nodes: [N('a'), N('b', { y: 160 })] }));
    expect(r.flow.nodes.map(n => n.id)).toEqual(['a', 'b']);               // was empty
    expect(r.notice).toContain('已自動修補 1 處');
  });

  it('duplicate and long ids get new ids, links follow the first, huge coordinates are clamped, all counted', async () => {
    const long = 'x'.repeat(90);
    const r = await open(project({ title: 'T', nodes: [N('a'), N('a', { y: 160, text: 'second a' }), N(long, { x: 1e15 }), N('b', { y: 300 })],
      edges: [E('e1', 'a', long), E('e1', long, 'b'), E('e3', 'b', 'b')] }));
    const ids = r.flow.nodes.map(n => n.id);
    expect(new Set(ids).size).toBe(4);
    expect(ids[0]).toBe('a');
    expect(r.flow.nodes[1].text).toBe('second a');
    expect(ids[2]).toBe('x'.repeat(80));
    expect(r.flow.nodes[2].x).toBe(999990);
    expect(r.flow.edges.map(e => [e.from, e.to])).toEqual([['a', ids[2]], [ids[2], 'b']]);   // were dropped (id cut for the step only)
    expect(new Set(r.flow.edges.map(e => e.id)).size).toBe(2);
    // second a, long id cut, x clamped, duplicate e1, e1 from and e1 to (cut), self link dropped
    expect(r.notice).toMatch(/已自動修補 \d+ 處/);
    expect(await app.eval(() => afRepairs)).toBeGreaterThanOrEqual(5);
    expect(app.errors).toEqual([]);
  });

  it('steps past the 500th are dropped and counted', async () => {
    const nodes = Array.from({ length: 520 }, (_, i) => N('n' + i, { y: i * 80 }));
    const r = await open(project({ title: 'T', nodes, edges: [] }));
    expect(r.flow.nodes.length).toBe(500);
    expect(r.notice).toContain('已自動修補 20 處');
  });
});
