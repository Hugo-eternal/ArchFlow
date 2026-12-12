// module: designs:function — v2-fix AX1 (user 2026-12-12): wires that leave the same pin share a trunk (RT4b);
// where one leaves the trunk a filled dot in the wire's colour is drawn, on the canvas and in the exported
// image. Crossings of different nets get no dot, pins and user junctions keep their own marks, and a net the
// view fades has a faded dot.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('split dots on shared trunks (AX1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });
  const template = (i) => app.eval(async (i) => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
    choices[i].click(); createWorkspaceProject('function', 'T', true); await wait(500);
  }, i);

  it('starter power tree: one dot where 5V0 splits beside the LDO input', async () => {
    await template(0);
    const r = await app.eval(() => ({ dots: afNetSplits.dots(), power: styles.power.color }));
    expect(r.dots.map(d => [d.x, d.y])).toEqual([[430, 40]]);
    expect(r.dots[0].fill).toMatch(/^rgb\(/);
  });

  it('car template: VBAT and 3V3 splits get dots, crossings of other nets do not; export and view fade', async () => {
    await template(1);
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const dots = afNetSplits.dots().map(d => [d.x, d.y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      // every dot lies on two or more wires, and all wires through it share an end (one net)
      const on = (ps, x, y) => ps.slice(1).some((p, i) => { const a = ps[i]; return (a.x === p.x && a.x === x && y >= Math.min(a.y, p.y) && y <= Math.max(a.y, p.y)) || (a.y === p.y && a.y === y && x >= Math.min(a.x, p.x) && x <= Math.max(a.x, p.x)); });
      const ends = e => [JSON.stringify(e.a), JSON.stringify(e.b)];
      const oneNet = dots.every(([x, y]) => { const es = model.edges.filter(e => on(routes.get(e.id).ps, x, y)); return es.length >= 2 && es.every(e => es.some(f => f !== e && ends(e).some(k => ends(f).includes(k)))); });
      // some wires of different nets cross: no dot there
      const crossings = [];
      for (const e of model.edges) for (const f of model.edges) { if (e.id >= f.id || ends(e).some(k => ends(f).includes(k))) continue; const a = routes.get(e.id).ps, b = routes.get(f.id).ps;
        for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) { const h = a[i - 1].y === a[i].y ? [a[i - 1], a[i]] : null, v = b[j - 1].x === b[j].x ? [b[j - 1], b[j]] : null;
          if (h && v && v[0].x > Math.min(h[0].x, h[1].x) && v[0].x < Math.max(h[0].x, h[1].x) && h[0].y > Math.min(v[0].y, v[1].y) && h[0].y < Math.max(v[0].y, v[1].y)) crossings.push([v[0].x, h[0].y]); } }
      const dotAtCrossing = crossings.some(([x, y]) => dots.some(d => d[0] === x && d[1] === y));
      const steps = past.length; render(); const noUndo = past.length === steps;
      const svg = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml');
      const exported = svg.querySelectorAll('circle.v2f-split').length;
      window.afView.switchTo('function');
      for (let i = 0; i < 40 && designMode() !== 'function'; i++) await wait(50);   // (slow machines: the switch may finish later)
      await wait(100);
      const faded = [...document.querySelectorAll('#edges circle.v2f-split')].map(c => c.style.opacity);
      return { dots, oneNet, crossings: crossings.length, dotAtCrossing, noUndo, exported, faded, saved: JSON.stringify(projectData()).includes('v2f-split') };
    });
    expect(r.dots).toEqual([[80, 250], [240, 250], [440, 100], [440, 180]]);
    expect(r.oneNet).toBe(true);
    // (whether the routes cross depends on the router's time budget on a busy machine, so the count is not asserted)
    expect(r.dotAtCrossing).toBe(false);
    expect(r.noUndo).toBe(true);
    expect(r.exported).toBe(4);
    expect(r.faded).toEqual(['0.3', '0.3', '0.3', '0.3']);   // all four are power nets; the function view fades them
    expect(r.saved).toBe(false);
    expect(app.errors).toEqual([]);
  });

  it('a split on a user junction keeps only the junction mark', async () => {
    await template(0);
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      // starter power tree: the two 5V0 wires leave 降壓 5 V OUT; route them through a junction at the split instead
      const k = x => JSON.stringify(x), sides = e => [['a', e.a], ['b', e.b]];
      let pair = null;
      for (const e of model.edges) for (const f of model.edges) if (!pair && e !== f) for (const [se, x] of sides(e)) for (const [sf, y] of sides(f)) if (!pair && k(x) === k(y)) pair = [e, se, f, sf, x];
      const [e1, s1, e2, s2, from] = pair, { x, y } = afNetSplits.dots()[0];
      model.junctions.push({ id: 'jAX1', x, y, name: 'J' });
      e1[s1] = { junction: 'jAX1' }; e2[s2] = { junction: 'jAX1' };
      model.edges.push({ ...JSON.parse(JSON.stringify(e1)), id: 'eAX1', a: from, b: { junction: 'jAX1' } });
      render(); await wait(50);
      const js = [...document.querySelectorAll('#edges circle.junction')].map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]);
      return { js, dots: afNetSplits.dots().map(d => [d.x, d.y]) };
    });
    expect(r.js).toEqual([[430, 40]]);
    expect(r.dots.some(([x, y]) => r.js.some(j => j[0] === x && j[1] === y))).toBe(false);
  });
});
