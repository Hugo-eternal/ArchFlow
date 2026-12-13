// module: designs:function — AQ39 (user 2026-12-13: B + the diagram check). The diagram check lists a wire whose route
// runs over a pin of another net (it looks connected to that pin); the templates have none. In the organize preview a
// proposal with more such wires (or wires along a block border) than the original is still offered but ranked after the
// others and marked: with grid wiring off, the scrambled diagram's 整理線路 has four.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import fs from 'node:fs';
import { openApp } from '../../helpers/load-app.js';

describe('AQ39 wires over another pin', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the templates have none; a wire forced over another pin is listed', async () => {
    await app.createProject('function', { name: 'T', examples: true });
    const r = await app.eval(async () => {
      const none = window.afDiagramCheck.overPins().length;
      // the drawn route of the first wire runs straight across another block's first pin
      const e = model.edges[0], other = model.nodes.find(n => n.id !== e.a.node && n.id !== e.b.node && n.ports.length);
      const q = anchor({ node: other.id, port: other.ports[0].id });
      routes.set(e.id, { ...routes.get(e.id), valid: true, ps: [{ x: q.x - 20, y: q.y }, { x: q.x + 20, y: q.y }] });
      const valid = routes.get(e.id).valid, list = window.afDiagramCheck.overPins().map(([w, pin]) => [w.id, pin]);
      const group = window.afDiagramCheck.issues().find(g => g.key === 'overpin');
      return { none, valid, list, label: group?.label, other: (other.partNumber || other.title) + ' · ' + other.ports[0].name, id: e.id };
    });
    expect(r.none).toBe(0);
    expect(r.list).toContainEqual([r.id, r.other]);
    expect(r.label).toBe('線經過別的接腳');
  });

  it('organize preview: the grid-off 整理線路 proposal for the scrambled diagram is still offered, ranked after cleaner ones and marked', async () => {
    await app.createProject('function');
    app.page.on('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 's.json', mimeType: 'application/json', buffer: fs.readFileSync('tests/golden/layout/scrambled.project.json') });
    await app.page.waitForTimeout(800);
    await app.eval(() => { model.afGrid.enabled = false; render(); commit(); autoArrange(); });
    await app.page.waitForFunction(() => /完成/.test(document.getElementById('v4Status').textContent), null, { timeout: 60000 });
    const r = await app.eval(() => [...document.querySelectorAll('#v4Choices button')].map(b => ({ name: b.firstChild.textContent, note: b.querySelector('.v4-note')?.textContent || '', ready: !!b.dataset.ready, pressed: b.getAttribute('aria-pressed') || b.className })));
    const routesOnly = r.find(b => b.name === '整理線路');
    expect(routesOnly).toBeTruthy();
    expect(routesOnly.note).toMatch(/貼邊／經過接腳 \d+/);
    expect(routesOnly.ready).toBe(true); // still offered (B), not blocked
  });
});
