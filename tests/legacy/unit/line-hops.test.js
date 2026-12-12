// module: designs:function — v2-fix AX4 (user 2026-12-12): the design option 「交叉處畫跳線」 (wire colours section
// of the panel, default off) draws a small half circle where a horizontal wire crosses a vertical one. Canvas and
// export; saved with the design; one undo step; the click area and routes do not change.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('line hops (AX4)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function');
    await app.eval(async () => { const wait = ms => new Promise(r => setTimeout(r, ms));
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await wait(500); select(null); });
  });
  afterAll(async () => { await app?.close(); });

  it('off by default; the panel checkbox turns it on with arcs on canvas and in the export, one undo step', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const arcs = () => [...document.querySelectorAll('#edges path.wire')].filter(p => /A5,5/.test(p.getAttribute('d'))).length;
      const off = { arcs: arcs(), box: document.getElementById('v2fHops')?.checked };
      const hitsBefore = [...document.querySelectorAll('#edges path.wire-hit')].map(p => p.getAttribute('d')).join('|');
      const steps = past.length, box = document.getElementById('v2fHops');
      box.click(); await wait(100);
      const on = { arcs: arcs(), crossings: afLineHops.crossings(), flag: model.afLineHops, oneStep: past.length === steps + 1, box: document.getElementById('v2fHops')?.checked,
        hits: [...document.querySelectorAll('#edges path.wire-hit')].map(p => p.getAttribute('d')).join('|') === hitsBefore };
      const svg = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml');
      on.exported = [...svg.querySelectorAll('path.wire')].filter(p => /A5,5/.test(p.getAttribute('d'))).length;
      undo(); await wait(100);
      const undone = { arcs: arcs(), flag: !!model.afLineHops };
      return { off, on, undone };
    });
    expect(r.off).toEqual({ arcs: 0, box: false });
    expect(r.on.crossings).toBeGreaterThan(0);
    expect(r.on.arcs).toBeGreaterThan(0);
    expect(r.on).toMatchObject({ flag: true, oneStep: true, box: true, hits: true });
    expect(r.on.exported).toBe(r.on.arcs);
    expect(r.undone).toEqual({ arcs: 0, flag: false });
  });

  it('is saved with the design and survives reopening the file', async () => {
    await app.eval(() => afLineHops.set(true));
    const saved = await app.eval(() => projectData());
    expect(saved.designs.find(d => d.diagram?.afLineHops)).toBeTruthy();
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(900);
    const r = await app.eval(() => [model.afLineHops, document.querySelectorAll('#edges path.wire.v2f-hopped').length > 0]);
    expect(r).toEqual([true, true]);
    expect(app.errors).toEqual([]);
  });
});
