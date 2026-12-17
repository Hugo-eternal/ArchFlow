// module: designs:function — v2-fix V1 (user report 2026-11-30): a connector from the parts library could not be
// turned (R, the selection bar's Turn and the panel did nothing). Now each turn rotates it 90° clockwise: the bar,
// its pins, numbers and names move together, wires stay on their pins, and the angle is saved.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('connector rotation (V1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  for (const grid of [false, true]) {
    it(`turns in 90° steps with its wires${grid ? ' (grid on)' : ''}`, async () => {
      await app.createProject('function', { examples: false });
      const r = await app.eval(async grid => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        if (grid) { model.afGrid = { ...(model.afGrid || {}), enabled: true, size: 10 }; }
        const vw = document.getElementById('view'), vr = vw.getBoundingClientRect();
        select(null); document.getElementById('add').click(); await wait(150); document.activeElement?.blur?.();
        const B = model.nodes.at(-1); B.x = 600; B.y = 200;
        window.afLib.insert('conn_fpc', { x: vr.left + 300, y: vr.top + 300 });
        const C = model.nodes.find(n => n.afConn);
        model.edges.push({ id: 'eRot', a: { node: C.id, port: C.ports[2].id }, b: { node: B.id, port: B.ports.find(p => p.side === 'l').id } });
        render(); commit(); select({ type: 'node', id: C.id }); await wait(100);
        const v = document.getElementById('view').getBoundingClientRect(), z = camera.z;
        const steps = [];
        for (let i = 0; i < 4; i++) {
          const canRotate = window.afLib.canRotate(), before = C.afConn.rot || 0;
          document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }));
          await wait(150);
          const byKey = (C.afConn.rot || 0) !== before;
          if (!byKey) window.afLib.rotate();
          await wait(150);
          const el = document.getElementById(C.id), box = el.getBoundingClientRect();
          const dot = p => { const d = el.querySelector(`[data-port="${p.id}"]`).getBoundingClientRect(); return { x: (d.left + d.width / 2 - box.left) / z, y: (d.top + d.height / 2 - box.top) / z }; };
          const nums = [...el.querySelectorAll('.af41-num')].map(s => { const b = s.getBoundingClientRect(); return { x: (b.left + b.width / 2 - box.left) / z, y: (b.top + b.height / 2 - box.top) / z }; });
          const ports = C.ports.map(p => ({ side: p.side, off: p.afGridOffset, ...dot(p) }));
          const a = anchor({ node: C.id, port: C.ports[2].id }), d = dot(C.ports[2]);
          const names = [...el.querySelectorAll('.af41-name')].map(s => getComputedStyle(s).writingMode);
          steps.push({ canRotate, byKey, rot: C.afConn.rot || 0, w: C.w, h: C.h, x: C.x, y: C.y, ports, nums, names, wired: model.edges.some(e => e.id === 'eRot' && e.a.port === C.ports[2].id),
            anchorGap: Math.hypot(a.x - C.x - d.x, a.y - C.y - d.y), glyph: el.querySelector('.af41-glyph')?.getAttribute('viewBox') });
          if (i === 0) steps.at(-1).savedRot = JSON.stringify(projectData()).includes('"rot":90');
        }
        return steps;
      }, grid);
      const sides = { 0: 'r', 90: 'b', 180: 'l', 270: 't' };
      expect(r.map(s => s.rot)).toEqual([90, 180, 270, 0]);
      for (const s of r) {
        expect(s.canRotate).toBe(true);
        expect(s.wired).toBe(true);
        expect(new Set(s.ports.map(p => p.side))).toEqual(new Set([sides[s.rot]]));
        if (s.rot % 180) expect(s.w).toBeGreaterThan(s.h); else expect(s.h).toBeGreaterThan(s.w);
        expect(s.glyph).toBe(`0 0 ${s.w} ${s.h}`);
        expect(s.anchorGap).toBeLessThan(2);
        // each number sits on the bar in line with its pin
        for (const [i, p] of s.ports.entries()) {
          const n = s.nums[i];
          if (s.rot % 180) expect(Math.abs(n.x - p.x), `num ${i} at ${s.rot}`).toBeLessThan(2); else expect(Math.abs(n.y - p.y), `num ${i} at ${s.rot}`).toBeLessThan(2);
        }
        // names on a horizontal bar are vertical text; never upside down
        for (const m of s.names) expect(m).toBe(s.rot % 180 ? 'vertical-rl' : 'horizontal-tb');
        if (grid) { for (const k of ['x', 'y', 'w', 'h']) expect(s[k] % 10, k).toBe(0); for (const p of s.ports) expect(p.off % 10).toBe(0); }
      }
      expect(r[0].savedRot).toBeTruthy();
    });
  }

  it('keeps the angle through save and reload', async () => {
    await app.createProject('function', { examples: false });
    await app.eval(async () => {
      const vr = document.getElementById('view').getBoundingClientRect();
      window.afLib.insert('conn_fpc', { x: vr.left + 300, y: vr.top + 300 });
      const C = model.nodes.find(n => n.afConn); window.afConn.rotate(C); window.afConn.rotate(C); window.afConn.rotate(C);
    });
    const saved = await app.eval(() => projectData());
    app.page.on('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(800);
    const r = await app.eval(() => { const C = model.nodes.find(n => n.afConn); return { rot: C.afConn.rot, sides: [...new Set(C.ports.map(p => p.side))], w: C.w, h: C.h }; });
    expect(r).toEqual({ rot: 270, sides: ['t'], w: r.w, h: r.h });
    expect(r.w).toBeGreaterThan(r.h);
  });
});

// v2-fix AR6 (architecture re-audit 2026-12-16): E2 kept a board-to-board connector from an old file drawing, but
// validation accepted only the kinds the panel offers, so opening such a file turned it into an FPC (and saving made it
// permanent).
describe('a b2b connector from an old file stays b2b (AR6)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });
  it('validateDiagram keeps kind b2b; unknown kinds still become fpc', async () => {
    const r = await app.eval(() => {
      window.afLib.insert('conn_fpc');
      const d = JSON.parse(JSON.stringify(model)), c = d.nodes.find(n => n.afSym === 'conn');
      const kindAfter = k => { c.afConn.kind = k; return validateDiagram(JSON.parse(JSON.stringify(d))).nodes.find(n => n.id === c.id).afConn.kind; };
      return { b2b: kindAfter('b2b'), har: kindAfter('har'), junk: kindAfter('xyz') };
    });
    expect(r).toEqual({ b2b: 'b2b', har: 'har', junk: 'fpc' });
    expect(app.errors).toEqual([]);
  });
});
