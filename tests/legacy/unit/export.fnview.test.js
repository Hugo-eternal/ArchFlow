// module: export — v2-fix B19 (user report): exporting a design in the function view drew a light rectangle
// over every block that has power metrics, stretching far above it. The function view hides the metrics band
// (AD2), and the export measured the hidden element (no box → coordinates near the window origin).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('export in the function view (B19)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('every rectangle in a block group stays inside its block; the power view still draws the metrics band', async () => {
    const r = await app.eval(async () => {
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 500));
      const check = () => { const d = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml'); let bad = 0, bands = 0;
        for (const rc of d.querySelectorAll('rect')) { const x = +rc.getAttribute('x'), y = +rc.getAttribute('y'), w = +rc.getAttribute('width'), h = +rc.getAttribute('height');
          const col = model.nodes.filter(n => Math.abs(x - (n.x + 1)) < 0.5 && Math.abs(w - (size(n).w - 2)) < 0.5); if (!col.length) continue; // a metrics band: 1 px inside a block, 2 px narrower
          bands++; if (!col.some(n => y >= n.y - 0.5 && y + h <= n.y + size(n).h + 0.5)) bad++; }
        return { bad, bands }; };
      window.afView.switchTo('function'); await new Promise(r => setTimeout(r, 300)); const fn = check();
      window.afView.switchTo('power'); await new Promise(r => setTimeout(r, 300)); const pw = check();
      return { fn, pw, withMetrics: model.nodes.filter(n => n.voltage || n.current).length };
    });
    expect(r.fn).toEqual({ bad: 0, bands: 0 });
    expect(r.pw.bad).toBe(0);
    expect(r.pw.bands).toBeGreaterThan(0);
  });
});
