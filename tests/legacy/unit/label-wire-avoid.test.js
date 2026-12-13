// module: designs:function — AQ15 (user 2026-12-13: as suggested): wire names sat on other nets' wires (on the car
// template as created: PWM over 3V3, 3V3 on the PWM wire, VGL in the gap above its wire touching VGH's). Placing a name
// now counts other nets' wires (as thin boxes: stroke and 1 unit) besides blocks and other names; the diagram check lists
// names still on another wire (「線路名稱靠在其他線上」).
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const template = (app, which) => app.eval(async (which) => {
  const all = [...document.querySelectorAll('#startScreen .af-template-choice')];
  (which === 'starter' ? all.find(b => b.classList.contains('af16-simple')) : all.filter(b => !b.classList.contains('af16-simple'))[which]).click();
  createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 500)); select(null);
}, which);

for (const locale of ['zh-Hant', 'en']) {
  describe(`AQ15 wire names off other wires (${locale})`, () => {
    let app;
    beforeAll(async () => { app = await openApp({ locale }); await app.createProject('function'); });
    afterAll(async () => { await app?.close(); });

    it('no template has a wire name on another net\'s wire, in either view', async () => {
      for (const which of ['starter', 0, 1]) {
        await template(app, which);
        for (const view of ['function', 'power']) {
          const r = await app.eval(async v => { window.afView.switchTo(v); await new Promise(r => setTimeout(r, 300)); return window.afLabelAvoid.onWires().map(id => model.edges.find(e => e.id === id)?.name); }, view);
          expect(r, `${which} ${view}`).toEqual([]);
        }
      }
    });

    it('a name on another wire is listed by the diagram check, and the next placement moves it off', async () => {
      await template(app, 1);
      const r = await app.eval(async () => {
        // PWM's name, put back on the 3V3 wire it used to cover
        const pwm = model.edges.find(e => e.name === 'PWM'), v33 = model.edges.find(e => e.name === '3V3' && simplify(routes.get(e.id).ps).length >= 2);
        const el = document.querySelector(`#edges text.netlabel[data-edge-id="${pwm.id}"]`), ps = simplify(routes.get(v33.id).ps), seg = ps.slice(1).map((b, i) => [ps[i], b]).find(([a, b]) => a.x === b.x);
        el.setAttribute('x', seg[0].x - 14); el.setAttribute('y', (seg[0].y + seg[1].y) / 2); el.setAttribute('text-anchor', 'start');
        const before = window.afLabelAvoid.onWires().includes(pwm.id);
        // the diagram check reads the names as drawn: listed while it is there
        const listed = window.afDiagramCheck.issues().find(g => g.key === 'labelwire')?.items.map(i => i.sel.id) || [];
        window.afLabelAvoid.run();
        const after = window.afLabelAvoid.onWires().includes(pwm.id);
        return { before, listed: listed.includes(pwm.id), after, groups: window.afDiagramCheck.issues().filter(g => g.items.length).map(g => g.key) };
      });
      expect(r.before).toBe(true);
      expect(r.listed).toBe(true);
      expect(r.after).toBe(false);
      expect(r.groups).not.toContain('labelwire');
    });
  });
}
