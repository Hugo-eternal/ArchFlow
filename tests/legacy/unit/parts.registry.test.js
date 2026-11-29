// module: designs:function — v2-fix L3: checks on the parts registry (PARTS, L3878), so adding a part or
// module cannot leave a hole: unique ids, both names, an icon, a schematic glyph for every passive part,
// legal pins, common values that survive the value tidy-up, and module data that inserts cleanly.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

for (const locale of ['zh-Hant', 'en']) {
  describe(`parts registry (${locale})`, () => {
    let app, reg;
    beforeAll(async () => {
      app = await openApp({ locale });
      await app.createProject('function', { examples: false });
      reg = await app.eval(() => ({
        items: window.afLib.items.map(i => ({ ...i })),
        cats: window.afLib.cats.map(c => c[0]),
        icons: Object.fromEntries(window.afLib.items.map(i => [i.icon, window.afLib.icon(i.icon)])),
        modules: window.afLib.modules().map(k => ({ key: k, spec: window.afLib.module(k) })),
      }));
    });
    afterAll(async () => { await app?.close(); });

    it('ids are unique and every entry has both names, a known category and keywords', () => {
      const ids = reg.items.map(i => i.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const i of reg.items) {
        expect(i.zh, i.id).toBeTruthy();
        expect(i.en, i.id).toBeTruthy();
        expect(reg.cats, i.id).toContain(i.cat);
        expect(i.kw, i.id).toBeTruthy();
      }
    });

    it('every entry has a list icon (not the empty fallback)', () => {
      for (const i of reg.items) expect(reg.icons[i.icon], i.id).toMatch(/<(path|rect|circle)/);
    });

    it('every passive part inserts with a schematic glyph and legal pins', async () => {
      const r = await app.eval(() => {
        const v = document.getElementById('view').getBoundingClientRect(), out = {};
        for (const i of window.afLib.items.filter(i => i.cat === 'pas')) {
          window.afLib.insert(i.id, { x: v.left + v.width / 2, y: v.top + v.height / 2 });
          const n = model.nodes.at(-1), el = document.getElementById(n.id);
          out[i.id] = { glyph: !!el?.querySelector('.af24-glyph path'), pins: n.ports.map(p => [p.name, p.side]), ok: n.afSym === i.sym };
          select(null); model.nodes = model.nodes.filter(x => x !== n); render(); commit();
        }
        return out;
      });
      for (const [id, x] of Object.entries(r)) {
        expect(x.ok, id).toBe(true);
        expect(x.glyph, id).toBe(true);
        expect(x.pins.length, id).toBeGreaterThan(0);
        for (const [name, side] of x.pins) { expect(name, id).toBeTruthy(); expect(['l', 'r', 't', 'b'], id).toContain(side); }
        expect(new Set(x.pins.map(p => p[0])).size, id).toBe(x.pins.length);
      }
    });

    it('every common value is unchanged by the value tidy-up (units already right)', async () => {
      const r = await app.eval(() => {
        const v = document.getElementById('view').getBoundingClientRect(), bad = [];
        for (const i of window.afLib.items.filter(i => i.presets?.length)) {
          window.afLib.insert(i.id, { x: v.left + v.width / 2, y: v.top + v.height / 2 });
          const n = model.nodes.at(-1);
          select({ type: 'node', id: n.id });
          const input = [...document.querySelectorAll('#inspector label')].find(l => /^(標示|名稱|電壓|Label|Name|Voltage)/i.test(l.textContent.trim()))?.querySelector('input');
          for (const value of i.presets) { input.value = value; input.dispatchEvent(new Event('change', { bubbles: true })); if (input.value !== value) bad.push(`${i.id}: ${value} → ${input.value}`); }
          select(null); model.nodes = model.nodes.filter(x => x !== n); render(); commit();
        }
        return bad;
      });
      expect(r).toEqual([]);
    });

    it('every module template refers only to its own nodes and inserts without errors (none since E6)', async () => {
      for (const { key, spec } of reg.modules) {
        const keys = new Set(spec.nodes.map(n => n.key));
        expect(keys.size, key).toBe(spec.nodes.length);
        for (const [a, , , b] of spec.wires) { expect(keys.has(a), `${key}: ${a}`).toBe(true); expect(keys.has(b), `${key}: ${b}`).toBe(true); }
        expect(spec.done?.zh && spec.done?.en, key).toBeTruthy();
      }
      for (const { key, spec } of reg.modules) {
        const r = await app.eval(k => { const n0 = model.nodes.length, e0 = model.edges.length; const ok = window.afTpl[k](); return { ok, nodes: model.nodes.length - n0, edges: model.edges.length - e0 }; }, key);
        expect(r).toEqual({ ok: true, nodes: spec.nodes.length, edges: spec.wires.length });
      }
      expect(app.errors).toEqual([]);
    });
  });
}
