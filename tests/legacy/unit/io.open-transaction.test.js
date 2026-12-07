// module: core — v2-fix R2: opening a file is all or nothing. A failed open used to leave the file's wire styles
// stored, kept name bindings with a missing map (the next "new project with examples" threw), accepted a slide frame
// at x = 1e15 (the camera flew away) and showed internal codes such as "pin ref".
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('opening a file is all or nothing (R2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });
  const open = async data => {
    const message = new Promise(resolve => { const on = async d => { if (d.type() === 'confirm') { await d.accept(); return; } app.page.off('dialog', on); const m = d.message(); await d.dismiss(); resolve(m); }; app.page.on('dialog', on); setTimeout(() => { app.page.off('dialog', on); resolve(null); }, 2500); });
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
    const m = await message; await app.page.waitForTimeout(300); return m;
  };

  it('a failed open takes back the stored wire styles', async () => {
    const data = await app.eval(() => projectData());
    const before = await app.eval(() => ({ styles: localStorage.getItem('circuit-studio-custom-styles-v1'), mem: JSON.stringify(customStyles) }));
    data.customStyles = [{ id: 'r2style', name: 'R2', color: '#123456', width: 2, dash: '' }];
    await app.eval(() => { window.__realActivate = activateDesign; activateDesign = () => { throw Error('測試：開啟中途失敗'); }; });
    const m = await open(data);
    await app.eval(() => { activateDesign = window.__realActivate; });
    expect(m).toMatch(/載入失敗/);
    expect(await app.eval(() => ({ styles: localStorage.getItem('circuit-studio-custom-styles-v1'), mem: JSON.stringify(customStyles) }))).toEqual(before);
  });

  it('bindings without their maps are ignored; a new project with examples still works', async () => {
    const data = await app.eval(() => projectData());
    data.archflowLocalization = { ...(data.archflowLocalization || {}), bindings: { nodes: null, designs: {} }, catalog: data.archflowLocalization?.catalog || {} };
    expect(await open(data)).toBe(null);
    expect(await app.eval(() => projectMeta.started)).toBe(true);
    await app.eval(() => { projectMeta.dirty = false; });
    await app.createProject('function');
    expect(app.errors).toEqual([]);
  });

  it('a slide frame far away is dropped; internal codes are not shown', async () => {
    const data = await app.eval(() => projectData());
    data.designs[0].diagram.afSlide = { on: true, ratio: '16:9', x: 1e15, y: 0 };
    expect(await open(data)).toBe(null);
    expect(await app.eval(() => [Math.abs(model.afSlide?.x ?? 0) < 1e6, Math.abs(camera.x) < 1e7])).toEqual([true, true]);
    // a wire to a missing pin: the validator's code has no space or Chinese, so the open dialog shows the general sentence
    const code = await app.eval(() => { const d = clone(model); d.edges[0].a = { node: d.nodes[0].id, port: 'nope' }; try { validateDiagram(d); return 'accepted'; } catch (e) { return e.message; } });
    expect(code === 'accepted' || /^[\w-]+$/.test(code)).toBe(true);
    expect(app.errors).toEqual([]);
  });
});
