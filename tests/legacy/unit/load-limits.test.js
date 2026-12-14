// module: designs:function — AQ2: what the editor accepts must open again. Block sizes over 3000 (about 70 pins on one
// side grow a block to 3190) and coordinates of ±1,000,000 used to make baseValidateDiagram / the grid check reject the
// whole project (every design; autosave restore goes through the same path). Now sizes are capped at 20000 and
// coordinates at ±999,990 on both sides (the X / Y / W / H fields and opening a file), counted as repairs; a file that
// still fails the grid checks is snapped to the grid, or opens with grid wiring off.
// AQ3: counts. Creating stops at 50 blocks / 150 wires / 150 junctions / 300 text boxes (AQ12, user 2026-12-13: supported
// up to 50 / 150; a notice says why); opening still accepts 500 blocks / 2000 wires (files saved before the check), and
// text boxes beyond 1500 are counted as repairs instead of being dropped silently.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ2 size and coordinate limits', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { name: 'T', examples: true }); });
  afterAll(async () => { await app?.close(); });

  const load = (edit) => app.eval(src => {
    const raw = JSON.parse(JSON.stringify(projectData().designs[0].diagram));
    (0, eval)('(' + src + ')')(raw);
    afRepairs = 0;
    try { const c = validateDiagram(raw); return { ok: true, nodes: c.nodes.map(n => ({ x: n.x, y: n.y, w: n.w, h: n.h })), grid: c.afGrid.enabled, repairs: afRepairs }; }
    catch (err) { return { ok: false, error: err.message }; }
  }, edit.toString());

  it('coordinates beyond ±999,990 are clamped, not rejected', async () => {
    const r = await load(raw => { raw.nodes[0].x = 1e6; raw.nodes[1].y = -2e6; });
    expect(r.ok).toBe(true);
    expect(r.nodes[0].x).toBe(999990);
    expect(r.nodes[1].y).toBe(-999990);
    expect(r.repairs).toBeGreaterThanOrEqual(2);
  });

  it('a block taller than 3000 keeps its height; over 20000 is capped', async () => {
    const r = await load(raw => { raw.afGrid.enabled = false; raw.nodes[0].h = 3190; raw.nodes[1].w = 25000; });
    expect(r.ok).toBe(true);
    expect(r.nodes[0].h).toBe(3190);
    expect(r.nodes[1].w).toBe(20000);
  });

  it('a grid-wired file that fails the grid checks opens (snapped, or grid off) and counts a repair', async () => {
    const r = await load(raw => { raw.afGrid.enabled = true; raw.nodes[0].x = 5; raw.nodes[0].y = 7; });
    expect(r.ok).toBe(true);
    expect(r.repairs).toBeGreaterThanOrEqual(1);
    if (r.grid) expect([r.nodes[0].x % 10, r.nodes[0].y % 10]).toEqual([0, 0]);
  });

  it('the X field clamps to ±999,990 so the value saved can be opened', async () => {
    const r = await app.eval(async () => {
      if (!model.afGrid?.enabled) { model.afGrid = { ...(model.afGrid || { version: 1, size: 10, show: true }), enabled: true }; render(); commit(); }
      const n = model.nodes[1]; select({ type: 'node', id: n.id }); await new Promise(r => setTimeout(r, 120));
      const input = document.getElementById('ggNodeX'); input.value = '5000000'; input.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => setTimeout(r, 150));
      let reopened;
      try { reopened = validateDiagram(projectData().designs[0].diagram).nodes[1].x; } catch (err) { reopened = 'throw ' + err.message; }
      return { x: n.x, reopened };
    });
    expect(r).toEqual({ x: 999990, reopened: 999990 });
  });
});

describe('AQ3 count limits', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { name: 'T', examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('opening accepts more than the creation limit and does not drop text boxes silently', async () => {
    const r = await app.eval(() => {
      const base = JSON.parse(JSON.stringify(projectData().designs[0].diagram));
      base.afGrid = { ...base.afGrid, enabled: false };
      const grow = (raw, n) => { const src = raw.nodes[0]; for (let i = raw.nodes.length; i < n; i++) raw.nodes.push({ ...JSON.parse(JSON.stringify(src)), id: 'xn' + i, ref: 'U' + (i + 1), x: (i % 20) * 300, y: 400 + Math.floor(i / 20) * 200, ports: src.ports.map((p, k) => ({ ...p, id: 'xp' + i + '_' + k })) }); return raw; };
      const texts = n => Array.from({ length: n }, (_, i) => ({ id: 'xt' + i, text: 't' + i, x: i, y: -200, w: 100, size: 14 }));
      const out = {};
      try { out.n150 = validateDiagram(grow(JSON.parse(JSON.stringify(base)), 150)).nodes.length; } catch (e) { out.n150 = 'throw'; }
      try { validateDiagram(grow(JSON.parse(JSON.stringify(base)), 501)); out.n501 = 'ok'; } catch (e) { out.n501 = 'throw'; }
      const t1 = { ...JSON.parse(JSON.stringify(base)), texts: texts(305) };
      out.t305 = validateDiagram(t1).texts.length;
      afRepairs = 0;
      const t2 = { ...JSON.parse(JSON.stringify(base)), texts: texts(1510) };
      out.t1510 = validateDiagram(t2).texts.length; out.repairs = afRepairs;
      return out;
    });
    expect(r).toEqual({ n150: 150, n501: 'throw', t305: 305, t1510: 1500, repairs: 10 });
  });

  it('creating stops at the limit with a notice: new block, Ctrl+D, new text box', async () => {
    const r = await app.eval(async () => {
      model.afGrid = { ...model.afGrid, enabled: false };
      const src = model.nodes[0];
      for (let i = model.nodes.length; i < 50; i++) model.nodes.push({ ...JSON.parse(JSON.stringify(src)), id: 'xm' + i, ref: 'U' + (i + 1), x: (i % 20) * 300, y: 400 + Math.floor(i / 20) * 200, ports: src.ports.map((p, k) => ({ ...p, id: 'xq' + i + '_' + k })) });
      model.texts = Array.from({ length: 300 }, (_, i) => ({ id: 'xs' + i, text: 's', x: i, y: -300, w: 100, size: 14, color: '#243e5d', bold: false, italic: false }));
      render(); commit();
      const steps = past.length, out = {};
      document.getElementById('add').click(); await new Promise(r => setTimeout(r, 100));
      out.add = [model.nodes.length, document.getElementById('notice').textContent];
      select({ type: 'node', id: model.nodes[0].id }); window.afClipboard.duplicate(); await new Promise(r => setTimeout(r, 100));
      out.dup = model.nodes.length;
      out.text = [newFreeText({ x: 0, y: 0 }), model.texts.length];
      out.steps = past.length - steps;
      return out;
    });
    expect(r.add[0]).toBe(50);
    expect(r.add[1]).toMatch(/上限.*50/);
    expect(r.dup).toBe(50);
    expect(r.text).toEqual([null, 300]);
    expect(r.steps).toBe(0);
  });
});
