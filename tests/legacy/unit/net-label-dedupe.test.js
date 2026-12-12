// module: designs:function — AF15 dedupeLabels (engine L3053): a wire name that repeats the pin name right next to it is
// hidden, the pin already says it. v2-fix VA1 (verification 2026-12-12): only pin names that are shown count; with the
// pin names hidden (the car template) 7 wire names (I2C, PWM, AVDD, AVEE, VGH, VGL, LED+) were missing on the canvas.
// VA2: the diagram check is worked out again after the wires are redrawn (it listed I2C as covered before AX3 moved it).
import { describe, it, expect, afterEach } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const create = (app, i) => app.eval(async (i) => {
  [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'))[i].click();
  createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 600)); select(null);
}, i);
const labels = (app) => app.eval(() => [...document.querySelectorAll('#edges text.netlabel[data-edge-id]')].map(t => ({ text: t.textContent, shown: getComputedStyle(t).visibility === 'visible' && t.getBoundingClientRect().width > 0 })));

describe('wire names next to a pin of the same name (AF15, VA1)', () => {
  let app;
  afterEach(async () => { await app?.close(); app = null; });

  it('pin names hidden (car template): every wire name is shown, on the canvas and in the image', async () => {
    app = await openApp(); await app.createProject('function'); await create(app, 1);
    const pinsHidden = await app.eval(() => [...document.querySelectorAll('#blocks .pinname')].every(p => getComputedStyle(p).visibility === 'hidden'));
    expect(pinsHidden).toBe(true);
    for (const view of ['function', 'power']) {
      await app.eval(async (v) => { window.afView.switchTo(v); await new Promise(r => setTimeout(r, 300)); select(null); }, view);
      const l = await labels(app);
      expect(l.filter(x => !x.shown).map(x => x.text), view).toEqual([]);
      for (const n of ['I2C', 'PWM', 'AVDD', 'LED+']) expect(l.map(x => x.text)).toContain(n);
      const hiddenInImage = await app.eval(() => (exportSvgDocument(false).source.match(/<text[^>]*class="netlabel[^"]*"[^>]*visibility="hidden"[^>]*>[^<]*/g) || []).length);
      expect(hiddenInImage, view).toBe(0);
    }
    expect(app.errors).toEqual([]);
  });

  it('pin names shown (power tree): a wire named like the pin beside it is still hidden', async () => {
    app = await openApp(); await app.createProject('function'); await create(app, 0);
    const r = await app.eval(async () => {
      const e = model.edges.find(e => (edgeLabel(e) || '') === '12 V') || model.edges[0];
      const pin = model.nodes.find(n => n.id === e.a.node).ports.find(p => p.id === e.a.port).name;
      e.name = pin; render(); commit(); await new Promise(r => setTimeout(r, 200));
      const t = [...document.querySelectorAll('#edges text.netlabel[data-edge-id]')].find(t => t.textContent === pin);
      return { pin, hidden: t && getComputedStyle(t).visibility === 'hidden', dup: t?.classList.contains('af15-dup') };
    });
    expect(r).toEqual({ pin: 'OUT', hidden: true, dup: true });
    expect((await labels(app)).filter(x => !x.shown).map(x => x.text)).toEqual(['OUT']);
  });

  it('VA2: the diagram check follows the final wire names (none listed as covered once they are placed)', async () => {
    app = await openApp(); await app.createProject('function'); await create(app, 1);
    const r = await app.eval(async () => {
      render(); await new Promise(r => setTimeout(r, 1300));
      return { panel: document.getElementById('v2fCheck')?.textContent || '', covered: window.afLabelAvoid.covered() };
    });
    expect(r.covered).toEqual([]);
    expect(r.panel).toContain('沒有需要處理的項目');
    expect(r.panel).not.toContain('線路名稱被方塊遮住');
  });
});
