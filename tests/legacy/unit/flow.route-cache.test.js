// module: designs:flowchart — FQ20 (flowchart audit 2026-12-14; user: A): every change recomputed every link's route,
// also typing in the 文字 box (794 ms a key at 500 steps). The routes are kept while the steps' positions, sizes and
// shapes and the links' sides are the same.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('FQ20 routes are kept while only text changes', () => {
  let app, fl;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('flowchart', { examples: true });
    fl = app.page.frame({ name: 'af2-flow-frame' });
    await fl.waitForFunction(() => !!window.__flow && !!window.af2Routes);
  });
  afterAll(async () => { await app?.close(); });

  it('a text change keeps the routes; a move recomputes them', async () => {
    const id = await app.eval(() => activeDesignId);
    const before = await fl.evaluate(() => { window.__keep = window.af2Routes.m; return JSON.stringify(window.__flow.routes()); });
    // change only the text of a step (as the 文字 box does), through the host so the editor redraws
    await fl.evaluate(id => { const d = window.__flow.doc(); window.afFlowApi.load(id, { ...d, nodes: d.nodes.map(n => n.id === 'n5' ? { ...n, text: 'RESET 放開' } : n) }); }, id);
    await fl.waitForFunction(() => [...document.querySelectorAll('.fl-node')].some(g => g.textContent.includes('RESET 放開')));
    expect(await fl.evaluate(() => window.af2Routes.m === window.__keep)).toBe(true);
    expect(await fl.evaluate(() => JSON.stringify(window.__flow.routes()))).toBe(before);
    // move a step: new routes
    await fl.evaluate(id => { const d = window.__flow.doc(); window.afFlowApi.load(id, { ...d, nodes: d.nodes.map(n => n.id === 'n5' ? { ...n, x: n.x + 300 } : n) }); }, id);
    await fl.waitForFunction(() => window.af2Routes.m !== window.__keep);
    expect(await fl.evaluate(() => JSON.stringify(window.__flow.routes()))).not.toBe(before);
  });
});
