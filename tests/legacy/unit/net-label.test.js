// module: designs:function — v2-fix AX2 (user 2026-12-12): wires of one net (sharing a pin or junction) whose
// automatic names read the same are labelled once, on the shared trunk; different names and names placed by
// hand are all shown. Canvas and export alike.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('one name per net (AX2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });
  const template = (i) => app.eval(async (i) => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
    choices[i].click(); createWorkspaceProject('function', 'T', true); await wait(500);
  }, i);
  const shown = () => app.eval(() => [...document.querySelectorAll('#edges text.netlabel')].filter(l => l.style.display !== 'none' && l.getAttribute('visibility') !== 'hidden').map(l => l.textContent));

  it('starter power tree: 5V0 once, on the trunk both wires draw; the export matches', async () => {
    await template(0);
    const r = await app.eval(() => {
      const fives = model.edges.filter(e => edgeLabel(e) === '5V0'), [a, b] = fives.map(e => routes.get(e.id).ps);
      const l = [...document.querySelectorAll('#edges text.netlabel')].find(l => l.textContent === '5V0' && l.style.display !== 'none');
      const x = +l.getAttribute('x'), y = +l.getAttribute('y') + 7;
      // the label's anchor point lies on a segment of both wires
      const on = ps => ps.slice(1).some((p, i) => { const q = ps[i]; return q.y === p.y && p.y === y && x >= Math.min(q.x, p.x) && x <= Math.max(q.x, p.x); });
      const svg = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml');
      const exported = [...svg.querySelectorAll('text.netlabel')].filter(t => t.textContent === '5V0' && !/display:\s*none/.test(t.getAttribute('style') || '')).length;
      return { wires: fives.length, onBoth: on(a) && on(b), trunk: l.dataset.afTrunk, exported, hidden: afNetLabels.hidden().length };
    });
    expect(await shown()).toEqual(['12 V', '5V0', '3V3']);
    expect(r).toEqual({ wires: 2, onBoth: true, trunk: '1', exported: 1, hidden: 1 });
  });

  it('car template: VBAT and 3V3 once each; a different name or a hand-placed name is shown', async () => {
    await template(1);
    const count = (list, t) => list.filter(x => x === t).length;
    const s0 = await shown();
    expect([count(s0, 'VBAT'), count(s0, '3V3')]).toEqual([1, 1]);
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const vbat = model.edges.filter(e => edgeLabel(e) === 'VBAT');
      vbat[1].name = 'VBAT_B'; render(); await wait(50);
      const a = [...document.querySelectorAll('#edges text.netlabel')].filter(l => l.style.display !== 'none').map(l => l.textContent);
      vbat[1].name = 'VBAT';
      render(); await wait(50);
      const id = afNetLabels.hidden()[0], e = model.edges.find(x => x.id === id);
      e.afLabelMark = { version: 1, x: 0, y: 0, angle: 0 }; render(); await wait(50);
      const marked = document.querySelector(`#edges text.netlabel[data-edge-id="${id}"]`)?.style.display;
      delete e.afLabelMark; render();
      return { a, marked, steps: JSON.stringify(projectData()).includes('afTrunk') };
    });
    expect(count(r.a, 'VBAT')).toBe(1);
    expect(count(r.a, 'VBAT_B')).toBe(1);
    expect(r.marked).not.toBe('none');
    expect(r.steps).toBe(false);
    expect(app.errors).toEqual([]);
  });
});
