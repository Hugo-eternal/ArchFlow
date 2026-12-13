// module: designs:function — AQ10: on the automotive template, the organize preview's 逐條改善 (route by route) put three
// 3V3 wires over the MCU's PWM pin and along the MCU edge, and the names the organizer placed repeated (VBAT three
// times); the diagram check still said nothing was wrong. A refinement may no longer add segments that pass over a pin
// of another net or run along a block border (uiPinHits), and AX2 now also de-duplicates organizer-placed names.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// wire segments passing over a pin of another net (route end points from the canvas)
const overPins = () => {
  const par = {}, f = x => par[x] === x ? x : (par[x] = f(par[x]));
  for (const e of model.edges) { const a = JSON.stringify(e.a), b = JSON.stringify(e.b); par[a] ??= a; par[b] ??= b; par[f(a)] = f(b); }
  const pins = new Map();
  for (const e of model.edges) { const ps = routes.get(e.id)?.ps; if (!ps?.length) continue; pins.set(JSON.stringify(e.a), ps[0]); pins.set(JSON.stringify(e.b), ps.at(-1)); }
  const out = [];
  for (const e of model.edges) {
    const ps = simplify(routes.get(e.id)?.ps || []), net = f(JSON.stringify(e.a));
    for (let i = 0; i + 1 < ps.length; i++) { const a = ps[i], b = ps[i + 1];
      for (const [k, q] of pins) { if (f(k) === net) continue;
        const on = (Math.abs(a.x - b.x) < .5 && Math.abs(q.x - a.x) < .5 && q.y > Math.min(a.y, b.y) - .5 && q.y < Math.max(a.y, b.y) + .5) || (Math.abs(a.y - b.y) < .5 && Math.abs(q.y - a.y) < .5 && q.x > Math.min(a.x, b.x) - .5 && q.x < Math.max(a.x, b.x) + .5);
        if (on) out.push(e.id + '>' + k); } }
  }
  return out;
};

describe('AQ10 逐條改善 on the automotive template', () => {
  let app;
  beforeAll(async () => {
    app = await openApp();
    await app.eval(async () => {
      [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'))[1].click();
      createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 400));
    });
    await app.page.waitForTimeout(400);
  });
  afterAll(async () => { await app?.close(); });

  it('applying 逐條改善 adds no wire over another pin and shows each organizer name once', async () => {
    expect(await app.page.evaluate(`(${overPins})()`)).toEqual([]);
    await app.eval(() => autoArrange());
    await app.page.waitForFunction(() => /完成/.test(document.getElementById('v4Status').textContent), null, { timeout: 60000 });
    const offered = await app.eval(() => { const b = [...document.querySelectorAll('#v4Choices input,#v4Choices button')].find(e => /逐條改善/.test(e.value || e.textContent)); if (b) b.click(); return !!b; });
    if (offered) {
      await app.page.waitForTimeout(300);
      await app.eval(() => document.getElementById('v4Apply').click());
      await app.page.waitForTimeout(600);
    }
    const r = await app.page.evaluate(`(() => ({ over: (${overPins})(), names: [...document.querySelectorAll('#edges text.netlabel')].map(t => t.textContent.trim()) }))()`);
    expect(r.over).toEqual([]);
    const counts = r.names.reduce((m, t) => (m[t] = (m[t] || 0) + 1, m), {});
    expect(counts.VBAT || 0).toBeLessThanOrEqual(1);
    expect(counts['3V3'] || 0).toBeLessThanOrEqual(1);
    expect(app.errors).toEqual([]);
  });
});
