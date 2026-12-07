// module: designs:function — v2-fix W2 (user request): a multi-line wire symbol (LVDS, Sync …). The wire panel
// has a 線數 (line count) field; 2 or more draws a slash and the count at the middle of the wire, in the wire's
// colour, whatever the wire kind. Saved with the design, one undo step, and part of the exported image.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('multi-line wire symbol (W2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('panel field, mark at the middle, kinds, undo, save, export', async () => {
    await app.createProject('function');
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await wait(500);
      const sig = model.edges.find(e => e.kind === 'signal'), pw = model.edges.find(e => e.kind === 'power');
      select({ type: 'edge', id: sig.id }); render(); await wait(200);
      const input = document.querySelector('#inspector .v2f-lines-input'), initial = input?.value;
      const steps = past.length;
      input.value = '4'; input.dispatchEvent(new Event('change')); await wait(150);
      const mark = document.querySelector(`#edges .v2f-multi[data-edge-id="${sig.id}"]`);
      const ps = routes.get(sig.id).ps, box = mark?.getBBox(), segs = ps.slice(1).map((p, i) => [ps[i], p]);
      const near = box && segs.some(([a, b]) => { const cx = box.x + box.width / 2, cy = box.y + box.height / 2; return cx >= Math.min(a.x, b.x) - 20 && cx <= Math.max(a.x, b.x) + 20 && cy >= Math.min(a.y, b.y) - 20 && cy <= Math.max(a.y, b.y) + 20; });
      const after = { count: sig.afLines, text: mark?.querySelector('text')?.textContent, stroke: mark?.querySelector('path')?.getAttribute('stroke'), wire: sig.color || styles.signal.color, oneStep: past.length === steps + 1, near, panel: document.querySelector('#inspector .v2f-lines-input')?.value };
      window.afSetWireLines(pw.id, 2); const power = document.querySelector(`#edges .v2f-multi[data-edge-id="${pw.id}"] text`)?.textContent;
      const saved = JSON.parse(JSON.stringify(projectData())).designs[0].diagram.edges.find(e => e.id === sig.id)?.afLines;
      const svg = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml');
      const exported = [...svg.querySelectorAll('.v2f-multi text')].map(t => t.textContent).sort();
      document.getElementById('undo').click(); await wait(150);
      const undone = [model.edges.find(e => e.id === pw.id).afLines, document.querySelectorAll('#edges .v2f-multi').length];
      window.afSetWireLines(sig.id, 1); const cleared = ['afLines' in model.edges.find(e => e.id === sig.id), document.querySelectorAll('#edges .v2f-multi').length];
      return { initial, after, power, saved, exported, undone, cleared };
    });
    expect(r.initial).toBe('1');
    expect(r.after).toMatchObject({ count: 4, text: '4', oneStep: true, near: true, panel: '4' });
    expect(r.after.stroke.toLowerCase()).toBe(r.after.wire.toLowerCase());
    expect(r.power).toBe('2');
    expect(r.saved).toBe(4);
    expect(r.exported).toEqual(['2', '4']);
    expect(r.undone).toEqual([undefined, 1]);
    expect(r.cleared).toEqual([false, 0]);
  });
  it('FB1: the count survives save and reopen (open file path)', async () => {
    const ids = await app.eval(() => { const es = model.edges.slice(0, 3); window.afSetWireLines(es[0].id, 4); window.afSetWireLines(es[1].id, 2); return es.map(e => e.id); });
    const saved = await app.eval(() => projectData());
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(900);
    const r = await app.eval(ids => ({ lines: ids.map(id => model.edges.find(e => e.id === id)?.afLines), marks: [...document.querySelectorAll('#edges .v2f-multi text')].map(t => t.textContent).sort() }), ids);
    expect(r.lines).toEqual([4, 2, undefined]);
    expect(r.marks).toEqual(['2', '4']);
    expect(app.errors).toEqual([]);
  });
});
