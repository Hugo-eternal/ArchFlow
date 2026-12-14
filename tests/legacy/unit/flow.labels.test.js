// module: designs:flowchart — FQ16 (flowchart audit 2026-12-14): link labels sat at a fixed place (30 px from a decision,
// else the middle), so the example's loop-back link ran through an N and long labels covered a decision's tip; the
// export's bounds left labels out, cutting a long one at the chart's edge. Labels now look for a clear place along
// their link, and the export counts them.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// boxes of the labels, the steps and every link segment, in chart units, read from the editor's drawing
const scan = () => {
  const doc = window.__flow.doc(), routes = window.__flow.routes();
  const labels = [...document.querySelectorAll('.fl-edge')].flatMap(g => { const r = g.querySelector(':scope > g > rect'); return r ? [{ id: g.dataset.edge, x: +r.getAttribute('x'), y: +r.getAttribute('y'), w: +r.getAttribute('width'), h: +r.getAttribute('height') }] : []; });
  const hits = [];
  for (const b of labels) {
    for (const n of doc.nodes) if (n.x < b.x + b.w && n.x + n.w > b.x && n.y < b.y + b.h && n.y + n.h > b.y) hits.push(b.id + ' on ' + n.id);
    for (const [id, pts] of Object.entries(routes)) if (id !== b.id) for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], c = pts[i];
      if (Math.min(a.x, c.x) < b.x + b.w && Math.max(a.x, c.x) > b.x && Math.min(a.y, c.y) < b.y + b.h && Math.max(a.y, c.y) > b.y) hits.push(b.id + ' crossed by ' + id);
    }
  }
  return { labels, hits };
};

describe('FQ16 link labels', () => {
  let app, fl;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('flowchart', { examples: true });
    fl = app.page.frame({ name: 'af2-flow-frame' });
    await fl.waitForFunction(() => !!window.__flow && document.querySelectorAll('.fl-edge').length > 10);
  });
  afterAll(async () => { await app?.close(); });

  it('no label in the example touches a step or another link (the loop-back link crossed the N of ID 正確？)', async () => {
    const r = await fl.evaluate(scan);
    expect(r.labels.length).toBeGreaterThan(3);
    expect(r.hits).toEqual([]);
  });

  it('the export bounds hold every label, also a long one on a decision at the edge of the chart', async () => {
    const id = await app.eval(() => activeDesignId);
    await fl.evaluate(id => window.afFlowApi.load(id, { title: 'L', lanes: [], nodes: [
      { id: 'a', type: 'decision', text: '重試？', x: 40, y: 40, w: 160, h: 100 },
      { id: 'b', type: 'process', text: 'B', x: 40, y: 200, w: 160, h: 60 },
      { id: 'c', type: 'process', text: 'C', x: 40, y: 320, w: 160, h: 60 }],
    edges: [{ id: 'e1', from: 'a', to: 'b', label: 'Y' }, { id: 'e2', from: 'b', to: 'c', label: '' }, { id: 'e3', from: 'c', to: 'a', label: '重新上電並等待穩定後再試一次' }] }), id);
    await fl.waitForFunction(() => document.querySelectorAll('.fl-edge > g > rect').length === 2);
    const r = await fl.evaluate(() => {
      const svg = new DOMParser().parseFromString(window.__flow.svg(), 'image/svg+xml').documentElement;
      const [x, y, w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
      return [...svg.querySelectorAll('.fl-edge > g > rect')].map(r => { const a = +r.getAttribute('x'), b = +r.getAttribute('y'); return a >= x && b >= y && a + +r.getAttribute('width') <= x + w && b + +r.getAttribute('height') <= y + h; });
    });
    expect(r).toEqual([true, true]);
  });
});
