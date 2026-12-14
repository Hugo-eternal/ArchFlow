// module: designs:flowchart — FQ25 (flowchart audit 2026-12-14): links ended on the shape's box, not on its drawn edge:
// 8.5 px short of an input/output's slant, 9 px below a document's wave, and a link lined up with a step beside a delay
// could start over the delay's half circle.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('FQ25 link endpoints sit on the drawn edge', () => {
  let app, routes;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('flowchart', { examples: false });
    const fl = app.page.frame({ name: 'af2-flow-frame' });
    await fl.waitForFunction(() => !!window.afFlowApi);
    const id = await app.eval(() => activeDesignId);
    const N = (id, type, x, y, w, h) => ({ id, type, text: id, x, y, w, h });
    await fl.evaluate(([id, nodes]) => window.afFlowApi.load(id, { title: 't', lanes: [], nodes, edges: [
      { id: 'e1', from: 'a', to: 'io', fromSide: 'r', toSide: 'l' },
      { id: 'e2', from: 'io', to: 'b', fromSide: 'r', toSide: 'l' },
      { id: 'e3', from: 'doc', to: 'p2', fromSide: 'b', toSide: 't' },
      { id: 'e4', from: 'dl', to: 'p3', fromSide: 'b', toSide: 't' }] }),
    [id, [N('a', 'process', 0, 0, 160, 60), N('io', 'io', 300, 0, 160, 60), N('b', 'process', 600, 0, 160, 60),
      N('doc', 'document', 0, 200, 160, 60), N('p2', 'process', 0, 400, 160, 60),
      N('dl', 'delay', 300, 200, 160, 60), N('p3', 'process', 400, 400, 80, 60)]]);
    await fl.waitForFunction(() => Object.keys(window.__flow.routes()).length === 4);
    routes = await fl.evaluate(() => window.__flow.routes());
  });
  afterAll(async () => { await app?.close(); });

  it('a link into or out of an input/output side meets its slant (k/2 inside the box)', () => {
    expect(routes.e1.at(-1)).toEqual({ x: 309, y: 30 });          // slant 18: the left edge is at 9 at mid height
    expect(routes.e2[0]).toEqual({ x: 451, y: 30 });
  });
  it('a link out of a document bottom starts on the wave (0.12 h above the box)', () => {
    expect(routes.e3[0].x).toBe(80);
    expect(routes.e3[0].y).toBeCloseTo(252.8, 5);
  });
  it('a link out of a delay bottom stays on the straight part when it lines up', () => {
    expect(routes.e4[0].x).toBeLessThanOrEqual(430);               // the half circle starts at 460 - 30
    expect(routes.e4[0].y).toBe(260);
  });
});
