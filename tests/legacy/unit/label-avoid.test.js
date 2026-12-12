// module: designs:function — v2-fix AX3 (user 2026-12-12): an automatic wire name that lands on a block or on
// another name moves to the nearest free spot on its own wire (canvas and export). Names placed by hand stay
// where they are, and one left on a block is listed by the diagram check.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('wire names avoid blocks (AX3)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('starter power tree: the second 5V0 wire\'s name leaves the LDO block, on its own wire, and exports there', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[0].click(); createWorkspaceProject('function', 'T', true); await wait(500);
      // AX2 shows a net's repeated name once; give the second 5V0 wire (to 周邊負載) its own name so it is drawn
      const fives = model.edges.filter(e => edgeLabel(e) === '5V0'); fives[1].name = '5V0 B'; render(); await wait(50);
      const boxes = model.nodes.map(n => { const s = size(n); return [n.x, n.y, n.x + s.w, n.y + s.h]; });
      const labels = [...document.querySelectorAll('#edges text.netlabel[data-edge-id]')].map(l => { const b = l.getBBox(); return { id: l.dataset.edgeId, text: l.textContent, moved: !!l.dataset.afMoved, x: l.getAttribute('x'), y: l.getAttribute('y'), b: [b.x, b.y, b.x + b.width, b.y + b.height] }; });
      const hits = labels.filter(l => boxes.some(([x1, y1, x2, y2]) => Math.min(x2, l.b[2]) - Math.max(x1, l.b[0]) > 2 && Math.min(y2, l.b[3]) - Math.max(y1, l.b[1]) > 2)).map(l => l.text);
      const moved = labels.filter(l => l.moved);
      // the moved name sits beside its own wire (within 30 units of one of its segments)
      const near = moved.every(l => { const ps = routes.get(l.id).ps, cx = (l.b[0] + l.b[2]) / 2, cy = (l.b[1] + l.b[3]) / 2;
        return ps.slice(1).some((p, i) => { const a = ps[i]; const dx = Math.max(Math.min(a.x, p.x) - cx, 0, cx - Math.max(a.x, p.x)), dy = Math.max(Math.min(a.y, p.y) - cy, 0, cy - Math.max(a.y, p.y)); return Math.hypot(dx, dy) < 30; }); });
      const svg = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml');
      const exported = moved.every(l => [...svg.querySelectorAll('text.netlabel')].some(t => t.textContent === l.text && t.getAttribute('x') === l.x && t.getAttribute('y') === l.y));
      return { hits, moved: moved.map(l => l.text), near, exported, covered: afLabelAvoid.covered(), saved: JSON.stringify(projectData()).includes('afMoved') };
    });
    expect(r.hits).toEqual([]);
    expect(r.moved).toEqual(['5V0 B']);
    expect(r.near).toBe(true);
    expect(r.exported).toBe(true);
    expect(r.covered).toEqual([]);
    expect(r.saved).toBe(false);
  });

  it('a name placed by hand on a block stays there and the diagram check lists it', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const e = model.edges[0], n = model.nodes.at(-1), s = size(n);
      e.afLabelMark = { version: 1, x: Math.round(n.x + s.w / 2), y: Math.round(n.y + s.h / 2), angle: 0 };
      select(null); render(); await wait(100);
      const l = document.querySelector(`#edges text.netlabel[data-edge-id="${e.id}"]`);
      const out = { x: l.getAttribute('x'), want: String(e.afLabelMark.x), moved: !!l.dataset.afMoved, covered: afLabelAvoid.covered().includes(e.id), check: document.getElementById('v2fCheck')?.textContent || '' };
      delete e.afLabelMark; render();
      return out;
    });
    expect(r.x).toBe(r.want);
    expect(r.moved).toBe(false);
    expect(r.covered).toBe(true);
    expect(r.check).toContain('線路名稱被方塊遮住');
    expect(app.errors).toEqual([]);
  });

  it('names moved off blocks stay inside the drawing: the car template with distinct names still fits a 16:9 slide at 1:1', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await wait(400);
      // distinct names, so AX2 (one name per net) does not hide any and AX3 has to place them all
      const seen = new Map(); for (const e of model.edges) { const t = edgeLabel(e); if (!t) continue; const n = (seen.get(t) || 0) + 1; seen.set(t, n); if (n > 1) e.name = t + '·' + n; }
      render(); await wait(100);
      const moved = document.querySelectorAll('#edges .netlabel[data-af-moved]').length;
      window.afSlide.set({ on: true, ratio: '16:9' }); const d = window.afSlide.draw(); window.afSlide.set({ on: false });
      return { moved, over: d.over, outside: d.outside };
    });
    expect(r.moved).toBeGreaterThan(0);
    expect(r).toMatchObject({ over: 1, outside: 0 });
  });

  it('VA4: after 整理線路 a name the organizer left on a block moves onto its wire; its leader line goes; hand-placed names stay', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await wait(500); select(null);
      autoArrange(); await wait(800); const can = !document.getElementById('v4Apply').disabled;
      document.getElementById('v4Apply').click(); await wait(800);
      const unified = model.edges.filter(e => e.afUnifiedLabel).length;
      const moved = [...document.querySelectorAll('#edges text.netlabel[data-af-moved]')].filter(t => model.edges.find(e => e.id === t.dataset.edgeId)?.afUnifiedLabel);
      // a hand-placed name on a block stays where it was put
      const e = model.edges.find(e => e.name === 'VBAT'), n = model.nodes.find(n => n.id === e.a.node);
      e.afLabelMark = { x: n.x + 20, y: n.y + 30 }; render(); await wait(300);
      const t = document.querySelector(`#edges text.netlabel[data-edge-id="${e.id}"]`);
      return { can, unified, covered: window.afLabelAvoid.covered().filter(id => id !== e.id), movedWithLeader: moved.filter(t => t.previousElementSibling?.classList.contains('ui-leader')).length, manualMoved: t?.dataset.afMoved === '1' };
    });
    expect(r.can).toBe(true);
    expect(r.unified).toBeGreaterThan(0);
    expect(r.covered).toEqual([]);
    expect(r.movedWithLeader).toBe(0);
    expect(r.manualMoved).toBe(false);
  });
});
