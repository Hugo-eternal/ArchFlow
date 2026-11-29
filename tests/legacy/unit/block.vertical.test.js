// module: designs:function — v2-fix E1 (user request 2026-11-29): blocks can be as small as two grid cells, and a
// block's text can be vertical, so a thin tall driver IC (TDDI/DDI, Source IC) can be drawn as in the user's sketch.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('small blocks and vertical text (E1)', () => {
  let app, id;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function', { examples: false });
    id = await app.eval(async () => { document.getElementById('add').click(); await new Promise(r => setTimeout(r, 300)); document.activeElement?.blur?.(); const n = model.nodes[0]; n.partNumber = 'TDDI/DDI'; n.ports = []; render(); commit(); return n.id; });
  });
  afterAll(async () => { await app?.close(); });
  const node = () => app.eval(id => { const n = model.nodes.find(x => x.id === id), el = document.getElementById(id); return { w: n.w, h: n.h, dir: n.afTextDir || 'h', free: !!n.afFree, cls: el.classList.contains('v2f-vtext'), mode: getComputedStyle(el.querySelector('.head')).writingMode, title: n.appearance?.titleSize }; }, id);

  it('the panel offers 文字方向 橫／直; vertical turns a wide block tall', async () => {
    const r = await app.eval(async id => {
      select({ type: 'node', id }); await new Promise(r => setTimeout(r, 400));
      const row = document.querySelector('#inspector .v2f-textdir');
      const before = [...row.querySelectorAll('button')].map(b => [b.textContent, b.getAttribute('aria-checked')]);
      row.querySelector('[data-dir=v]').click(); await new Promise(r => setTimeout(r, 400));
      return { before, after: document.querySelector('#inspector .v2f-textdir [data-dir=v]')?.getAttribute('aria-checked') };
    }, id);
    expect(r.before).toEqual([['橫', 'true'], ['直', 'false']]);
    expect(r.after).toBe('true');
    const n = await node();
    expect(n).toMatchObject({ dir: 'v', cls: true, mode: 'vertical-rl' });
    expect(n.h).toBeGreaterThan(n.w);
  });

  it('a corner drag makes it 40 wide (below the old 120 minimum); the vertical title keeps a readable size', async () => {
    const h = await app.eval(id => { const r = document.querySelector('#' + id + ' .resize').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5, z: camera.z }; }, id);
    const before = await node();
    const m = app.page.mouse;
    await m.move(h.x, h.y); await m.down(); await m.move(h.x - (before.w - 40) * h.z / 2, h.y + 20, { steps: 5 }); await m.move(h.x - (before.w - 40) * h.z, h.y + 40 * h.z, { steps: 5 }); await m.up();
    await new Promise(r => setTimeout(r, 300));
    const n = await node();
    expect(n.w).toBe(40);
    expect(n.free).toBe(true);
    expect(n.title).toBeGreaterThanOrEqual(12);
    expect(n.title).toBeLessThanOrEqual(24);
  });

  it('the export writes the vertical name as one text rotated 90°', async () => {
    const t = await app.eval(() => { const d = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml'); return [...d.querySelectorAll('text')].filter(t => /rotate\(90/.test(t.getAttribute('transform') || '')).map(t => t.textContent); });
    expect(t).toEqual(['TDDI/DDI']);
  });

  it('the direction is saved and reopened; 橫 turns the block back', async () => {
    const r = await app.eval(async id => {
      const saved = JSON.parse(JSON.stringify(projectData())), d = saved.designs[0].diagram.nodes.find(n => n.id === id);
      window.afTextDir.set(id, 'h'); await new Promise(r => setTimeout(r, 200));
      const n = model.nodes.find(x => x.id === id);
      return { saved: d.afTextDir, back: n.afTextDir || 'h', wide: n.w > n.h, cls: document.getElementById(id).classList.contains('v2f-vtext') };
    }, id);
    expect(r).toEqual({ saved: 'v', back: 'h', wide: true, cls: false });
  });
});
