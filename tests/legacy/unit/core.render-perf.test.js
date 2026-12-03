// module: core — AU3 (impeccable audit 2026-11-30): with about 100 blocks render() took about 1 s, because
// placePorts / syncPortVisibility / ggSyncGeometry / decoratePins read each block's style or label size right
// after writing the previous block (one forced style or layout pass per block). Loops now measure every block
// first, then write. Counted with Chrome's own RecalcStyleCount / LayoutCount, so the test does not depend on
// the machine's speed; and the ports must land exactly where per-block placement puts them.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

let app, cdp;
beforeAll(async () => {
  app = await openApp();
  await app.createProject('function');
  await app.eval(() => {
    const base = JSON.parse(JSON.stringify(model));
    const xs = base.nodes.map(n => n.x), ys = base.nodes.map(n => n.y);
    const W = Math.max(...xs) - Math.min(...xs) + 600, H = Math.max(...ys) - Math.min(...ys) + 400;
    const copies = Math.floor(100 / base.nodes.length), nodes = [], edges = [];
    for (let k = 0; k < copies; k++) {
      const id = s => s + '_' + k, dx = (k % 4) * W, dy = Math.floor(k / 4) * H;
      for (const n of base.nodes) { const c = JSON.parse(JSON.stringify(n)); c.id = id(n.id); c.x += dx; c.y += dy; c.ports.forEach(p => p.id = id(p.id)); nodes.push(c); }
      for (const e of base.edges) { const c = JSON.parse(JSON.stringify(e)); c.id = id(e.id); c.a = { node: id(e.a.node), port: id(e.a.port) }; c.b = { node: id(e.b.node), port: id(e.b.port) }; c.manual = null; edges.push(c); }
    }
    model.nodes.splice(0, model.nodes.length, ...nodes); model.edges.splice(0, model.edges.length, ...edges); model.junctions.length = 0;
    render(); commit();
  });
  cdp = await app.page.context().newCDPSession(app.page);
  await cdp.send('Performance.enable');
}, 60000);
afterAll(() => app?.close());

const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));

describe('render with many blocks (AU3)', () => {
  it('has the blocks and wires', async () => {
    const r = await app.eval(() => [model.nodes.length, model.edges.length]);
    expect(r[0]).toBeGreaterThanOrEqual(90);
    expect(r[1]).toBeGreaterThan(50);
  });

  // V2.14.0: 739 style recalculations for 100 blocks; now about 45 (14 layouts). The bound leaves room for timers
  // that run while the browser is loaded by other test workers.
  // Stabilised (2026-12-03): the counters are cumulative for the page, so timers that fire during the CDP round trips
  // (more of them while other test workers load the machine) were counted too — 196–273 instead of ~41 now and then.
  // Timers only ever add to a count, so the smallest of five renders is what render() itself does.
  it('render() forces far fewer style / layout passes than blocks', async () => {
    const n = await app.eval(() => model.nodes.length);
    let styles = Infinity, layouts = Infinity;
    for (let k = 0; k < 5; k++) {
      const a = await metrics();
      await app.eval(() => { render(); });
      const b = await metrics();
      styles = Math.min(styles, b.RecalcStyleCount - a.RecalcStyleCount); layouts = Math.min(layouts, b.LayoutCount - a.LayoutCount);
    }
    expect(styles, `style recalcs for ${n} blocks`).toBeLessThan(n);
    expect(layouts, `layouts for ${n} blocks`).toBeLessThan(n);
  });

  it('places every port exactly where per-block placement puts it', async () => {
    const diff = await app.eval(() => {
      const snap = () => [...document.querySelectorAll('#blocks .block .port')].map(p => p.style.left + ',' + p.style.top);
      render(); const batch = snap();
      for (const n of model.nodes) { const el = document.getElementById(n.id); if (el) placePorts(n, el); }
      const single = snap();
      return { count: batch.length, diff: batch.filter((v, i) => v !== single[i]).length };
    });
    expect(diff.count).toBeGreaterThan(100);
    expect(diff.diff).toBe(0);
  });

  it('pin label padding still follows the labels (inside names widen the block edge) and nothing threw', async () => {
    const r = await app.eval(() => {
      model.afPinLabels = 'inside'; render();
      const pads = model.nodes.map(n => document.getElementById(n.id)?.style.getPropertyValue('--af-pl') || '');
      model.afPinLabels = 'outside'; render();
      return { inside: pads.filter(v => parseFloat(v) > 0).length, hasFn: typeof window.afApplyPinModes };
    });
    expect(r.hasFn).toBe('function');
    expect(r.inside).toBeGreaterThan(10);
    expect(app.errors).toEqual([]);
  });
});
