// module: designs:function — AQ36: after adding a pin (「已新增 IN1，可直接輸入名稱。」) and naming it VIN in the panel, the
// status bar still said 「已新增 IN1」. A pin rename now says what the pin is called.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

for (const locale of ['zh-Hant', 'en']) {
  describe(`AQ36 pin rename message (${locale})`, () => {
    let app;
    beforeAll(async () => { app = await openApp({ locale }); await app.createProject('function', { name: 'T', examples: true }); });
    afterAll(async () => { await app?.close(); });

    it('naming a new pin in the panel replaces the 「已新增」 message', async () => {
      const r = await app.eval(async () => {
        const n = model.nodes[1]; select({ type: 'node', id: n.id });
        const before = n.ports.length;
        document.querySelector('#inspector .af15-port-add, #inspector [data-act="add-port"]')?.click();
        if (n.ports.length === before) { n.ports.push({ ...n.ports[0], id: 'xnewpin1', name: 'IN1' }); render(); commit(); select({ type: 'node', id: n.id }); }
        const p = n.ports.at(-1), added = document.getElementById('notice').textContent;
        const field = [...document.querySelectorAll('#inspector .af15-port-name')].find(i => i.value === p.name);
        field.value = 'VIN'; field.dispatchEvent(new Event('change', { bubbles: true }));
        return { added, name: p.name, notice: document.getElementById('notice').textContent };
      });
      expect(r.name).toBe('VIN');
      expect(r.notice).toMatch(/VIN/);
      expect(r.notice).not.toMatch(/IN1/);
    });
  });
}
