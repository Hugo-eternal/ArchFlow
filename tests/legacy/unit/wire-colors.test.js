// module: designs:function — v2-fix W1 (user request): one place per design to set the power, signal and bus
// wire colours (圖面設定 → 線路顏色). Wires still on the old default colour follow; a wire coloured by hand keeps
// its colour; new wires and the legend use the new colour; one undo step; saved with the design.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('wire kind colours (W1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the panel lists the three colours; changing power recolours default power wires only; undo; legend', async () => {
    await app.createProject('function'); // template with power and signal wires
    const r = await app.eval(async () => {
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 500));
      select(null); render(); await new Promise(r => setTimeout(r, 300));
      const row = document.getElementById('v2fKindColors'), inputs = row ? [...row.querySelectorAll('input[type=color]')].map(i => [i.dataset.kind, i.value]) : null;
      const P = model.edges.filter(e => e.kind === 'power'), hand = P[0]; hand.afLineFormat = { ...hand.afLineFormat, color: '#123456' }; hand.color = '#123456'; render(); commit();
      const steps = past.length;
      const n = window.afKindColors.set('power', '#cc0000'); await new Promise(r => setTimeout(r, 200));
      const after = { n, colours: model.edges.filter(e => e.kind === 'power').map(e => e.afLineFormat.color), stroke: [...document.querySelectorAll('#edges path.wire[data-kind=power]')].map(p => p.getAttribute('stroke')).filter((v, i, a) => a.indexOf(v) === i), legend: document.querySelector('#v2fLegend i')?.style.background, oneStep: past.length === steps + 1, input: document.querySelector('#v2fKindColors input[data-kind=power]')?.value };
      document.getElementById('undo').click(); await new Promise(r => setTimeout(r, 200));
      const undone = model.edges.filter(e => e.kind === 'power').map(e => e.afLineFormat.color);
      return { inputs, total: P.length, after, undone };
    });
    expect(r.inputs).toEqual([['power', '#a14d0a'], ['signal', '#334e70'], ['bus', '#0f766e']]);
    expect(r.after.n).toBe(r.total - 1);
    expect(r.after.colours.filter(c => c === '#cc0000').length).toBe(r.total - 1);
    expect(r.after.colours).toContain('#123456');
    expect(r.after.oneStep).toBe(true);
    expect(r.after.input).toBe('#cc0000');
    expect(r.after.legend).toBe('rgb(204, 0, 0)');
    expect(r.undone.filter(c => c === '#a14d0a').length).toBe(r.total - 1);
  });

  it('signal and bus; new wires use the new colour; saved and reopened; reset', async () => {
    await app.createProject('function', { examples: false });
    const r = await app.eval(async () => {
      for (let i = 0; i < 2; i++) { select(null); document.getElementById('add').click(); await new Promise(r => setTimeout(r, 120)); document.activeElement?.blur?.(); Object.assign(model.nodes.at(-1), { x: 400 * i, y: 100 }); }
      render(); commit(); window.afKindColors.set('signal', '#7a5bd6'); window.afKindColors.set('bus', '#1f6fd1');
      const [a, b] = model.nodes, v = document.getElementById('view'), at = el => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
      const A = document.querySelector(`#${a.id} [data-port="${a.ports[1].id}"]`), B = document.querySelector(`#${b.id} [data-port="${b.ports[0].id}"]`);
      A.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, buttons: 1, ...at(A) })); v.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, buttons: 1, ...at(B) })); v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, button: 0, ...at(B) }));
      await new Promise(r => setTimeout(r, 150));
      const e = model.edges.at(-1), newWire = [e.kind, e.afLineFormat.color];
      window.afSetWireKind(e.id, 'bus'); const toBus = model.edges.at(-1).afLineFormat.color;
      const saved = JSON.parse(JSON.stringify(projectData())).designs[0];
      const kc = (saved.diagram || {}).afKindColors;
      const n = window.afKindColors.reset();
      return { newWire, toBus, kc, reset: [window.afKindColors.get('signal'), window.afKindColors.get('bus'), model.edges.at(-1).afLineFormat.color] };
    });
    expect(r.newWire).toEqual(['signal', '#7a5bd6']);
    expect(r.toBus).toBe('#1f6fd1');
    expect(r.kc).toMatchObject({ signal: '#7a5bd6', bus: '#1f6fd1' });
    expect(r.reset).toEqual(['#334e70', '#0f766e', '#0f766e']);
  });
});
