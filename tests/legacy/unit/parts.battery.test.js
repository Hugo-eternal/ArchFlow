// module: designs:function — v2-fix E3: a battery symbol in the parts library: + (power pin) and − (ground pin),
// value 12V by default with 3.7V / 12V / 24V / 48V quick picks; its wires are power wires; rotating keeps the pin types.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('battery symbol (E3)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('inserts with typed + and − pins, a value and a glyph; rotating keeps the types', async () => {
    const r = await app.eval(async () => {
      const v = document.getElementById('view').getBoundingClientRect();
      const ok = window.afLib.insert('bat', { x: v.left + 200, y: v.top + 200 });
      const n = model.nodes.at(-1), pins = () => n.ports.map(p => [p.name, p.side, p.type]);
      const first = { ok, sym: n.afSym, title: n.title, glyph: !!document.querySelector('#' + n.id + ' .af24-glyph path'), pins: pins(), presets: window.afLib.items.find(i => i.id === 'bat').presets };
      select({ type: 'node', id: n.id }); window.afLib.rotate?.(); await new Promise(r => setTimeout(r, 100));
      return { ...first, rotated: pins() };
    });
    expect(r).toMatchObject({ ok: true, sym: 'bat', title: '電池', glyph: true, presets: ['3.7V', '12V', '24V', '48V'] });
    expect(r.pins).toEqual([['+', 'l', 'power'], ['−', 'r', 'gnd']]);
    expect(r.rotated.map(p => [p[0], p[2]])).toEqual([['+', 'power'], ['−', 'gnd']]);
  });

  it('a wire from the battery + to a block is a power wire', async () => {
    const kind = await app.eval(async () => {
      select(null); model = { nodes: [], edges: [], junctions: [], texts: [] }; render(); commit();
      const v = document.getElementById('view'), vr = v.getBoundingClientRect();
      window.afLib.insert('bat', { x: vr.left + 200, y: vr.top + 250 });
      window.afLib.insert('blk_ldo', { x: vr.left + 600, y: vr.top + 250 });
      await new Promise(r => setTimeout(r, 100));
      const b = model.nodes.find(n => n.afSym === 'bat'), l = model.nodes.find(n => n.afPart === 'blk_ldo'), pin = (n, name) => document.querySelector(`#${n.id} [data-port="${n.ports.find(p => p.name === name).id}"]`);
      const at = el => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
      if (!b || !l) return [null, b?.afSym, l?.afPart, model.nodes.length];
      const A = pin(b, '+'), B = pin(l, 'VIN');
      A.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, buttons: 1, ...at(A) }));
      v.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, buttons: 1, ...at(B) }));
      v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, button: 0, ...at(B) }));
      await new Promise(r => setTimeout(r, 100));
      return [model.edges.at(-1)?.kind, b?.ports.map(p => p.name).join('/'), l?.ports.map(p => p.name).join('/')];
    });
    expect(kind[0]).toBe('power');
  });

  // user request: the + and − ends can be swapped
  it('對調正負極 swaps the ends (horizontal and vertical), mirrors the glyph, keeps wires on the same pins and is saved', async () => {
    const r = await app.eval(async () => {
      select(null); model = { nodes: [], edges: [], junctions: [], texts: [] }; render(); commit();
      const v = document.getElementById('view').getBoundingClientRect();
      window.afLib.insert('bat', { x: v.left + 200, y: v.top + 200 });
      const n = model.nodes.at(-1), ids = n.ports.map(p => p.id);
      select({ type: 'node', id: n.id }); await new Promise(r => setTimeout(r, 300));
      const btn = () => document.querySelector('#inspector .af24-flip');
      const label = btn()?.textContent;
      btn().click(); await new Promise(r => setTimeout(r, 200));
      const m = model.nodes.find(x => x.id === n.id), sides = () => m.ports.map(p => [p.name, p.side]);
      const flipped = { sides: sides(), ids: m.ports.map(p => p.id), pressed: btn()?.getAttribute('aria-pressed'), mirror: !!document.querySelector('#' + n.id + ' .af24-glyph g[transform*="scale(-1 1)"]') };
      const saved = JSON.parse(JSON.stringify(projectData())).designs[0].diagram.nodes.find(x => x.id === n.id).afFlip;
      [...document.querySelectorAll('#inspector .af24-orient button[role=radio]')].find(b => b.textContent === '垂直').click(); await new Promise(r => setTimeout(r, 200));
      const vertical = model.nodes.find(x => x.id === n.id).ports.map(p => [p.name, p.side]);
      btn().click(); await new Promise(r => setTimeout(r, 200));
      const back = model.nodes.find(x => x.id === n.id).ports.map(p => [p.name, p.side]);
      return { label, ids, flipped, saved, vertical, back };
    });
    expect(r.label).toBe('⇄ 對調正負極');
    expect(r.flipped).toMatchObject({ sides: [['+', 'r'], ['−', 'l']], pressed: 'true', mirror: true });
    expect(r.flipped.ids).toEqual(r.ids);
    expect(r.saved).toBe(true);
    expect(r.vertical).toEqual([['+', 'b'], ['−', 't']]);
    expect(r.back).toEqual([['+', 't'], ['−', 'b']]);
  });
});
