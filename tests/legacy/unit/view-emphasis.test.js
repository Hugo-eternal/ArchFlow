// module: designs:function — v2-fix AD2: the function view stresses the signal wires and hides the
// value bands; the power view stresses the power wires and shows the values; the other wires stay,
// faded; an exported image follows the current view.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const state = () => {
  const paths = [...document.querySelectorAll('#edges path.wire')];
  const by = k => model.edges.map((e, i) => [e, paths[i]]).filter(([e]) => k(e.kind)).map(([, p]) => p.style.opacity || '1');
  const svg = exportSvgDocument(false).source;
  return {
    view: designMode(), power: [...new Set(by(k => k === 'power'))], other: [...new Set(by(k => k !== 'power'))],
    bands: [...document.querySelectorAll('#blocks .block-metrics')].filter(m => getComputedStyle(m).display !== 'none').length,
    exportFaded: [...new DOMParser().parseFromString(svg, 'image/svg+xml').querySelectorAll('path.wire')].filter(w => w.style.opacity === '0.3').length, exportValues: />(V|mA|A|W|%)<\/text>/.test(svg), /* BD2: values show units only (no 電壓 word) */
  };
};

describe('view emphasis (AD2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('power view stresses power wires and shows values; function view the opposite; export follows', async () => {
    await app.createProject('power');
    // the starter power tree has only power wires: add a signal wire between two blocks
    await app.eval(() => { const [a, , , b] = model.nodes; const pa = a.ports[0], pb = b.ports[0]; model.edges.push({ id: 'sigX', a: { node: a.id, port: pa.id }, b: { node: b.id, port: pb.id }, name: 'I2C', kind: 'signal', arrow: false, manual: null, voltage: '', current: '' }); render(); commit(); });
    const pw = await app.eval(state);
    expect(pw).toMatchObject({ view: 'power', power: ['1'], other: ['0.3'] });
    expect(pw.bands).toBeGreaterThan(0);
    expect(pw.exportFaded).toBe(1);
    expect(pw.exportValues).toBe(true);
    await app.eval(() => window.afView.switchTo('function'));
    const fn = await app.eval(state);
    expect(fn).toMatchObject({ view: 'function', power: ['0.3'], other: ['1'], bands: 0, exportValues: false });
    expect(fn.exportFaded).toBe(4);
  });

  it('nothing is faded when the diagram has only one kind of wire', async () => {
    await app.createProject('power');
    expect(await app.eval(state)).toMatchObject({ power: ['1'], other: [] });
    await app.eval(() => window.afView.switchTo('function'));
    expect(await app.eval(state)).toMatchObject({ power: ['1'], bands: 0 });
    expect(app.errors).toEqual([]);
  });
});
