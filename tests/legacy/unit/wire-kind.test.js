// module: designs:function — v2-fix AD1: the wire kind (signal / power / bus) is a real property:
// a wire to a power or ground pin is a power wire, each kind has its own look, the kind can be changed,
// and the canvas legend lists the kinds in use.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// draw a wire from port pa of block a to port pb of block b with pointer events, as a user does
const connect = async ([ai, pi, bi, qi]) => {
  const a = model.nodes[ai], b = model.nodes[bi], A = document.querySelector(`#${a.id} [data-port="${a.ports[pi].id}"]`), B = document.querySelector(`#${b.id} [data-port="${b.ports[qi].id}"]`);
  const at = el => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
  A.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, buttons: 1, ...at(A) }));
  const v = document.getElementById('view');
  v.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, buttons: 1, ...at(B) }));
  v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, button: 0, ...at(B) }));
  await new Promise(r => setTimeout(r, 100));
  const e = model.edges.at(-1);
  return { kind: e.kind, color: e.afLineFormat.color, width: e.afLineFormat.width, stroke: [...document.querySelectorAll('#edges path.wire')].at(-1).getAttribute('stroke') };
};

describe('wire kinds (AD1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('a wire between power pins is a power wire with the power look; other pins give a signal wire', async () => {
    await app.createProject('function', { examples: false });
    await app.eval(() => { for (let i = 0; i < 4; i++) document.getElementById('add').click(); const [a, b] = model.nodes; a.ports[1].type = 'power'; b.ports[0].type = 'power'; render(); commit(); });
    const p = await app.eval(connect, [0, 1, 1, 0]);
    expect(p).toMatchObject({ kind: 'power', color: '#a14d0a', width: 2.6 });
    const s = await app.eval(connect, [2, 1, 3, 0]);
    expect(s).toMatchObject({ kind: 'signal', color: '#334e70', width: 2.2 });
    expect(await app.eval(() => document.getElementById('notice').textContent)).toBe('訊號已連接。');
    // the legend lists both kinds in use
    expect(await app.eval(() => document.getElementById('v2fLegend')?.textContent)).toBe('電源訊號');
  });

  it('changing the kind: default look follows the kind, a custom colour is kept; one undo step; the panel offers the three kinds', async () => {
    await app.createProject('function');
    const r = await app.eval(() => {
      const e = model.edges[0], steps = past.length;
      select({ type: 'edge', id: e.id });
      const row = [...document.querySelectorAll('#inspector .af15-row')].find(x => /^類型/.test(x.textContent.trim()));
      const options = [...row.querySelectorAll('button')].map(b => b.textContent);
      [...row.querySelectorAll('button')].find(b => b.textContent === '電源').click();
      const afterPower = { kind: e.kind, color: model.edges[0].afLineFormat.color, steps: past.length - steps };
      // a custom colour stays when the kind changes again
      model.edges[0].afLineFormat.color = '#5b5394'; model.edges[0].color = '#5b5394'; commit();
      window.afSetWireKind(e.id, 'bus');
      const afterBus = { kind: model.edges[0].kind, color: model.edges[0].afLineFormat.color };
      undo();
      return { options, afterPower, afterBus, undone: model.edges[0].kind };
    });
    expect(r.options).toEqual(['訊號', '電源', '匯流排']);
    expect(r.afterPower).toEqual({ kind: 'power', color: '#a14d0a', steps: 1 });
    expect(r.afterBus).toEqual({ kind: 'bus', color: '#5b5394' });
    expect(r.undone).toBe('power');
  });

  it('templates keep their kinds and looks; a diagram with one kind shows no legend', async () => {
    await app.createProject('function'); // starter: signal and power wires
    expect(await app.eval(() => [...new Set(model.edges.map(e => e.kind + ':' + e.afLineFormat.color))].sort())).toEqual(['power:#a14d0a', 'signal:#334e70']);
    await app.eval(() => { model.edges = model.edges.filter(e => e.kind === 'signal'); render(); commit(); });
    expect(await app.eval(() => !!document.getElementById('v2fLegend'))).toBe(false);
    expect(app.errors).toEqual([]);
  });
});
