// module: core — v2-fix M6: one diagram, two views. Switching between the function view and the power
// view changes only the design type, keeps every block / pin / wire, and is one undo step.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('function ⇄ power view switch', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });
  const shape = () => app.eval(() => JSON.stringify({ n: model.nodes.map(n => [n.id, n.x, n.y, n.ports.map(p => [p.id, p.name, p.side])]), e: model.edges.map(e => [e.id, e.a, e.b]) }));

  it('switching keeps the diagram, is one undo step, and undo / redo restore the type', async () => {
    await app.createProject('function');
    const before = await shape(), p0 = await app.eval(() => past.length);
    expect(await app.eval(() => window.afView.switchTo('power'))).toBe(true);
    expect(await app.eval(() => [designMode(), currentDesign().type, document.body.classList.contains('workspace-current')])).toEqual(['power', 'power', true]);
    expect(await shape()).toBe(before);
    expect(await app.eval(() => past.length)).toBe(p0 + 1);
    await app.eval(() => undo());
    expect(await app.eval(() => [designMode(), currentDesign().type])).toEqual(['function', 'function']);
    expect(await shape()).toBe(before);
    await app.eval(() => redo());
    expect(await app.eval(() => designMode())).toBe('power');
    expect(app.errors).toEqual([]);
  });

  it('in the power view a block shows the power panel without errors; switching back keeps the power values', async () => {
    await app.createProject('function');
    await app.eval(() => window.afView.switchTo('power'));
    const r = await app.eval(() => { const n = model.nodes[0]; select({ type: 'node', id: n.id }); const t = document.getElementById('inspector').textContent; n.voltage = '5'; commit(); return { power: /電源設定/.test(t) }; });
    expect(r.power).toBe(true);
    await app.eval(() => { select(null); window.afView.switchTo('function'); });
    expect(await app.eval(() => [designMode(), model.nodes[0].voltage])).toEqual(['function', '5']);
    expect(app.errors).toEqual([]);
  });

  it('Shift+V toggles the view; the panel offers the switch when nothing is selected', async () => {
    await app.createProject('power');
    await app.eval(() => select(null));
    expect(await app.eval(() => [...document.querySelectorAll('#v2fViewRow button')].map(b => [b.textContent, b.getAttribute('aria-pressed')]))).toEqual([['功能檢視', 'false'], ['電源檢視', 'true']]  /* AD3 */);
    await app.page.keyboard.press('Shift+V');
    expect(await app.eval(() => designMode())).toBe('function');
    expect(await app.eval(() => document.querySelector('#v2fViewRow button[aria-pressed=true]')?.textContent)).toBe('功能檢視');
  });

  it('the switched type survives save and reopen', async () => {
    await app.createProject('function');
    await app.eval(() => window.afView.switchTo('power'));
    const saved = await app.eval(() => projectData());
    expect(saved.designs[0].type).toBe('power');
    app.page.once('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'v.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(800);
    expect(await app.eval(() => [currentDesign().type, designMode()])).toEqual(['power', 'power']);
    expect(app.errors).toEqual([]);
  });

  it('schedules are not affected', async () => {
    await app.createProject('schedule');
    expect(await app.eval(() => window.afView.switchTo('power'))).toBe(false);
    expect(await app.eval(() => [designMode(), !!document.getElementById('v2fViewRow')])).toEqual(['schedule', false]);
  });
});
