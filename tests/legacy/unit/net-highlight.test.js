// module: designs:function — v2-fix AX5 (user 2026-12-12): with the mouse on a wire or a pin, or a wire selected,
// the whole net (wires sharing a pin or junction) is stressed and the rest faded — by a generated stylesheet only,
// so the drawing, the undo history and the exported image do not change.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('net highlight (AX5)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function');
    await app.eval(async () => { const wait = ms => new Promise(r => setTimeout(r, ms));
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await wait(500); });
  });
  afterAll(async () => { await app?.close(); });
  // a point in the page (the app's frame coordinates) on the middle of a wire's longest segment
  const pointOn = (name) => app.eval((name) => {
    const e = model.edges.find(e => edgeLabel(e) === name), ps = routes.get(e.id).ps;
    let best = null; for (let i = 1; i < ps.length; i++) { const l = Math.abs(ps[i].x - ps[i - 1].x) + Math.abs(ps[i].y - ps[i - 1].y); if (!best || l > best.l) best = { l, x: (ps[i].x + ps[i - 1].x) / 2, y: (ps[i].y + ps[i - 1].y) / 2 }; }
    const el = document.querySelector('#edges path.wire'), m = el.getScreenCTM(), p = new DOMPoint(best.x, best.y).matrixTransform(m);
    return { id: e.id, x: p.x, y: p.y };
  }, name);
  const state = () => app.eval(() => ({ active: afNetHighlight.active(), lit: afNetHighlight.ids().sort() }));

  it('hovering a VBAT wire stresses the three VBAT wires; moving away clears it', async () => {
    const p = await pointOn('VBAT');
    const net = await app.eval(id => afNetHighlight.net([id]).sort(), p.id);
    expect(net.length).toBe(3);
    await app.page.mouse.move(p.x, p.y); await app.page.waitForTimeout(60);
    expect(await state()).toEqual({ active: true, lit: net });
    const faded = await app.eval(() => { const l = [...document.querySelectorAll('#edges text.netlabel')].find(l => l.textContent === 'I2C'); return getComputedStyle(l).opacity; });
    expect(faded).toBe('0.22');
    await app.page.mouse.move(2, 2); await app.page.waitForTimeout(60);
    expect((await state()).active).toBe(false);
  });

  it('hovering a pin stresses its net', async () => {
    const r = await app.eval(() => {
      const e = model.edges.find(e => edgeLabel(e) === 'VBAT'), port = document.querySelector(`[id="${e.a.node}"] .port[data-port="${e.a.port}"]`), b = port.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, net: afNetHighlight.net([e.id]).sort() };
    });
    await app.page.mouse.move(r.x, r.y); await app.page.waitForTimeout(60);
    expect(await state()).toEqual({ active: true, lit: r.net });
    await app.page.mouse.move(2, 2); await app.page.waitForTimeout(60);
  });

  it('a selected wire keeps its net stressed; nothing reaches the model, the history or the export', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const e = model.edges.find(e => edgeLabel(e) === '3V3_AON'), steps = past.length, before = JSON.stringify(model);
      select({ type: 'edge', id: e.id }); await wait(50);
      const on = [afNetHighlight.active(), afNetHighlight.ids().sort().join(), afNetHighlight.net([e.id]).sort().join()];
      const svg = exportSvgDocument(false).source;
      const exportedFade = /opacity:\s*\.?0?\.22|drop-shadow/.test(svg);
      select(null); await wait(50);
      return { on, exportedFade, after: afNetHighlight.active(), same: JSON.stringify(model) === before, steps: past.length === steps };
    });
    expect(r.on[0]).toBe(true);
    expect(r.on[1]).toBe(r.on[2]);
    expect(r.exportedFade).toBe(false);
    expect(r.after).toBe(false);
    expect(r.same).toBe(true);
    expect(r.steps).toBe(true);
    expect(app.errors).toEqual([]);
  });
});
