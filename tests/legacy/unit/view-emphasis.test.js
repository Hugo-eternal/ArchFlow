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

  it('CT4: a faded wire keeps a readable name (hint-ink, no opacity); the stressed view gets its colour back', async () => {
    await app.createProject('function');
    const label = () => app.eval(() => {
      const e = model.edges.find(x => x.kind === 'power'), l = document.querySelector(`#edges .netlabel[data-edge-id="${e.id}"]`);
      return { opacity: getComputedStyle(l).opacity, fill: getComputedStyle(l).fill };
    });
    const fn = await label();
    expect(fn).toMatchObject({ opacity: '1', fill: 'rgb(96, 115, 134)' });
    await app.eval(() => window.afView.switchTo('power'));
    const pw = await label();
    expect(pw.opacity).toBe('1');
    expect(pw.fill).not.toBe('rgb(96, 115, 134)');
    await app.eval(() => window.afView.switchTo('function'));
    expect(await label()).toMatchObject({ fill: 'rgb(96, 115, 134)' });
    expect(app.errors).toEqual([]);
  });

  it('nothing is faded when the diagram has only one kind of wire', async () => {
    await app.createProject('power');
    expect(await app.eval(state)).toMatchObject({ power: ['1'], other: [] });
    await app.eval(() => window.afView.switchTo('function'));
    expect(await app.eval(state)).toMatchObject({ power: ['1'], bands: 0 });
    expect(app.errors).toEqual([]);
  });

  it('VB1: "show power and function together" fades nothing and shows the values in both views; saved, undoable', async () => {
    await app.createProject('power');
    await app.eval(() => { const [a, , , b] = model.nodes; const pa = a.ports[0], pb = b.ports[0]; model.edges.push({ id: 'sigY', a: { node: a.id, port: pa.id }, b: { node: b.id, port: pb.id }, name: 'I2C', kind: 'signal', arrow: false, manual: null, voltage: '', current: '' }); render(); commit(); });
    // the switch is in the panel's view row when nothing is selected
    const sw = await app.eval(async () => { selection = null; inspector(); await new Promise(r => setTimeout(r, 30)); const c = document.querySelector('#v2fViewRow .v2f-both input'); return c && { checked: c.checked, role: c.getAttribute('role'), label: c.parentElement.textContent }; });
    expect(sw).toEqual({ checked: false, role: 'switch', label: '同時顯示電源與功能' });
    await app.eval(() => { document.querySelector('#v2fViewRow .v2f-both input').click(); });
    const pw = await app.eval(state);
    expect(pw).toMatchObject({ view: 'power', power: ['1'], other: ['1'], exportFaded: 0, exportValues: true });
    await app.eval(() => window.afView.switchTo('function'));
    const fn = await app.eval(state);
    expect(fn).toMatchObject({ view: 'function', power: ['1'], other: ['1'], exportFaded: 0, exportValues: true });
    expect(fn.bands).toBeGreaterThan(0);
    expect(await app.eval(async () => { selection = null; inspector(); await new Promise(r => setTimeout(r, 30)); return document.querySelector('#v2fViewRow .v2f-both input').checked; })).toBe(true);
    // saved with the diagram
    const saved = await app.eval(() => projectData());
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(900);
    expect(await app.eval(() => !!model.afViewBoth)).toBe(true);
    expect(await app.eval(state)).toMatchObject({ power: ['1'], other: ['1'] });
    // off again: the function view emphasis comes back; undo turns it on again
    await app.eval(() => window.afView.setBoth(false));
    expect(await app.eval(state)).toMatchObject({ view: 'function', power: ['0.3'], other: ['1'], bands: 0 });
    await app.eval(() => undo());
    expect(await app.eval(state)).toMatchObject({ power: ['1'], other: ['1'] });
    expect(app.errors).toEqual([]);
  });

  it('AQ6: "show power and function together" survives reopening the file', async () => {
    await app.eval(() => window.afView.setBoth(true));
    const saved = await app.eval(() => projectData());
    expect(saved.designs.find(d => d.diagram?.afViewBoth)).toBeTruthy();
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(900);
    expect(await app.eval(() => window.afView.both())).toBe(true);
    expect(app.errors).toEqual([]);
  });
});
