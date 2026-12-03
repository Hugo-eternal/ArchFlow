// module: designs:function — v2-fix BD1 (user 2026-12-03): port names sit outside the block by default (new designs
// and templates), so a block holds only its name, subtitle and values; 圖面設定 → 接點名稱 offers 方塊內／方塊外／不顯示.
// 不顯示 hides the names on the canvas (they show while the pointer is over the block), the export draws none, and it
// is saved. Older files keep the setting they were saved with.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('port names outside by default, or hidden (BD1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('a new design names its ports outside the blocks', async () => {
    const r = await app.eval(() => ({ mode: model.afPinLabels, inside: document.getElementById('world').classList.contains('af15-pins-inside') }));
    expect(r).toEqual({ mode: 'outside', inside: false });
  });

  it('不顯示: names hidden on the canvas, shown over the block, not exported; saved; one undo step', async () => {
    const r = await app.eval(async () => {
      const n = model.nodes.find(m => m.ports.length); select({ type: 'node', id: n.id }); render(); await new Promise(res => setTimeout(res, 300));
      const row = [...document.querySelectorAll('#inspector *')].find(e => e.children.length && e.firstElementChild?.textContent.trim() === '接點名稱' && e.querySelector('button'));
      const btn = [...row.querySelectorAll('button')].find(b => b.textContent.trim() === '不顯示'); const steps = past.length; btn.click(); await new Promise(res => setTimeout(res, 200)); select(null); render(); await new Promise(res => setTimeout(res, 200));
      const lab = document.querySelector(`#${n.id} .port .pinname`);
      const svg = exportSvgDocument(false).source, names = n.ports.map(p => p.name).filter(Boolean);
      return { mode: model.afPinLabels, steps: past.length - steps, vis: getComputedStyle(lab).visibility, exported: names.filter(x => svg.includes('>' + x + '<')), id: n.id };
    });
    expect(r.mode).toBe('hidden');
    expect(r.steps).toBe(1);
    expect(r.vis).toBe('hidden');
    await app.page.hover('#' + r.id);
    const shown = await app.eval(id => getComputedStyle(document.querySelector(`#${id} .port .pinname`)).visibility, r.id);
    expect(shown).toBe('visible');
    await app.page.mouse.move(2, 2);
    const svg = await app.eval(() => exportSvgDocument(false).source);
    const names = await app.eval(id => model.nodes.find(n => n.id === id).ports.map(p => p.name), r.id);
    for (const x of names) expect(svg.includes('port-label-overlay') ? svg.split('port-label-overlay')[1].includes('>' + x + '<') : false).toBe(false);
    const saved = await app.eval(() => projectData());
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(900);
    expect(await app.eval(() => model.afPinLabels)).toBe('hidden');
    expect(app.errors).toEqual([]);
  });

  it('a file saved with names inside keeps them inside', async () => {
    const saved = await app.eval(() => { model.afPinLabels = 'inside'; render(); commit(); return projectData(); });
    await app.page.setInputFiles('#file', { name: 'q.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(900);
    expect(await app.eval(() => model.afPinLabels)).toBe('inside');
  });
});
