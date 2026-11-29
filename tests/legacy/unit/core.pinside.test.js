// module: core — v2-fix plan §3.2: changing a pin's side in the pin table spaces it evenly with the
// pins already on that side and clears the block's manual wire paths.
// V2.10.1: with the grid on (default) the change was refused when the same spot was taken
// ("同側接點至少相隔兩格", the selector just snapped back); with the grid off the pin landed on top of
// the pin already there.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const moveSide = async (grid) => {
  model.afGrid = { ...(model.afGrid || { size: 10 }), enabled: grid };
  render(); commit();
  const n = model.nodes.find(n => n.ports.some(p => p.side === 'l') && n.ports.some(p => p.side === 'r'));
  for (const e of model.edges) if (e.a.node === n.id || e.b.node === n.id) e.manual = [{ x: 0, y: 0 }, { x: 0, y: 10 }];
  commit();
  const p = n.ports.find(p => p.side === 'l');
  const before = JSON.stringify(model), steps = past.length;
  select({ type: 'node', id: n.id });
  const sel = document.querySelector(`#inspector [data-port="${p.id}"] .af15-port-side`);
  sel.value = 'r'; sel.dispatchEvent(new Event('change', { bubbles: true }));
  await new Promise(r => setTimeout(r, 50));
  const m = model.nodes.find(x => x.id === n.id), right = m.ports.filter(q => q.side === 'r');
  const g = model.afGrid?.size || 10, length = m.h;
  const out = {
    side: m.ports.find(q => q.id === p.id).side,
    count: right.length,
    minGap: Math.min(...right.flatMap((a, i) => right.slice(i + 1).map(b => Math.abs(a.t - b.t) * length))),
    onGrid: !grid || right.every(q => Math.abs(q.afGridOffset / g - Math.round(q.afGridOffset / g)) < 1e-7 && q.afGridOffset >= g && q.afGridOffset <= length - g && Math.abs(q.t * length - q.afGridOffset) < 1e-6),
    manual: model.edges.filter(e => e.a.node === n.id || e.b.node === n.id).map(e => e.manual),
    steps: past.length - steps,
  };
  undo();
  out.undone = JSON.stringify(model) === before;
  return { ...out, g };
};

describe('moving a pin to another side (§3.2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  for (const grid of [true, false]) {
    it(`grid ${grid ? 'on' : 'off'}: the pin moves, pins on that side are spaced apart, manual paths are cleared, one undo step`, async () => {
      await app.createProject('function');
      const r = await app.eval(moveSide, grid);
      expect(r.side).toBe('r');
      expect(r.count).toBe(2);
      expect(r.minGap).toBeGreaterThanOrEqual(grid ? 2 * r.g - 1e-6 : 10);
      expect(r.onGrid).toBe(true);
      expect(r.manual.every(m => m === null)).toBe(true);
      expect(r.steps).toBe(1);
      expect(r.undone).toBe(true);
    });
  }
});
