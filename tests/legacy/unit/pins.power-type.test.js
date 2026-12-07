// module: designs:function — v2-fix FB8: a pin of an ordinary block can be a power or GND pin. The IN/OUT tag in
// the panel cycles in → out → I/O → power → GND; the type is saved, and a new wire from such a pin is a power wire.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('power and GND pins on any block (FB8)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('the tag cycles through power and GND; one undo step each; new wires from it are power wires', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(res => setTimeout(res, ms));
      model.nodes.push({ id: 'mcu', x: 60, y: 60, w: 180, h: 160, title: '', partNumber: 'MCU', ref: '', text: '', color: '#355c82', ports: [makePin('VDD', 'l', .5, 'in'), makePin('TX', 'r', .5, 'out')], showMetrics: {} });
      model.nodes.push({ id: 'ldo', x: 460, y: 60, w: 180, h: 160, title: '', partNumber: 'LDO', ref: '', text: '', color: '#355c82', ports: [makePin('OUT', 'r', .5, 'out')], showMetrics: {} });
      render(); commit(); select({ type: 'node', id: 'mcu' }); inspector(); await wait(100);
      const pin = () => model.nodes.find(n => n.id === 'mcu').ports[0];
      const tag = () => document.querySelector(`#inspector .af15-port[data-port="${pin().id}"] .af15-tag`);
      const seen = [], steps = past.length;
      for (let i = 0; i < 5; i++) { tag().click(); await wait(80); seen.push([pin().type, tag()?.textContent]); }
      const undoSteps = past.length - steps;
      while (pin().type !== 'power') { tag().click(); await wait(60); }
      const saved = JSON.parse(JSON.stringify(projectData())).designs[0].diagram.nodes.find(n => n.id === 'mcu').ports[0].type;
      const at = el => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; }, v = document.getElementById('view');
      const wire = async (pa, pb) => { const A = document.querySelector(`[data-port="${pa}"]:not(.af15-port)`), B = document.querySelector(`[data-port="${pb}"]:not(.af15-port)`);
        A.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, buttons: 1, ...at(A) }));
        v.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, buttons: 1, ...at(B) }));
        v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, button: 0, ...at(B) })); await wait(100);
        return model.edges.find(e => [e.a.port, e.b.port].includes(pa) && [e.a.port, e.b.port].includes(pb))?.kind; };
      const ldo = model.nodes.find(n => n.id === 'ldo').ports[0].id;
      const kind = await wire(ldo, pin().id), signal = await wire(model.nodes.find(n => n.id === 'mcu').ports[1].id, ldo);
      return { seen, undoSteps, saved, kind, signal };
    });
    expect(r.seen).toEqual([['out', 'OUT'], ['io', 'I/O'], ['power', 'PWR'], ['gnd', 'GND'], ['in', 'IN']]);
    expect(r.undoSteps).toBe(5);
    expect(r.saved).toBe('power');
    expect(r.kind).toBe('power');
    expect(r.signal).toBe('signal');
    expect(app.errors).toEqual([]);
  });
});
