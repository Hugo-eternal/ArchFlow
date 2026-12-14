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

  // AQ40 (user 2026-12-13: B): only the text turns; the block keeps its size (it used to turn tall, which the grid could refuse)
  it('the panel offers 文字方向 橫／直; vertical turns the text, not the block', async () => {
    const size0 = await node();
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
    expect({ w: n.w, h: n.h }).toEqual({ w: size0.w, h: size0.h });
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

  it('the direction is saved and reopened; 橫 turns the text back and the block keeps its size', async () => {
    const r = await app.eval(async id => {
      const saved = JSON.parse(JSON.stringify(projectData())), d = saved.designs[0].diagram.nodes.find(n => n.id === id);
      const w0 = model.nodes.find(x => x.id === id).w;
      window.afTextDir.set(id, 'h'); await new Promise(r => setTimeout(r, 200));
      const n = model.nodes.find(x => x.id === id);
      return { saved: d.afTextDir, back: n.afTextDir || 'h', same: n.w === w0, cls: document.getElementById(id).classList.contains('v2f-vtext') };
    }, id);
    expect(r).toEqual({ saved: 'v', back: 'h', same: true, cls: false });
  });

  // AQ40: on the car template (grid on) five blocks could not be turned vertical: their tall shape did not fit, the engine
  // undid it, and the status bar still said 「文字改為直書。」. Every block takes vertical text now, at its own size.
  it('AQ40: every block of the car template takes vertical text and says so', async () => {
    await app.eval(async () => { const all = [...document.querySelectorAll('#startScreen .af-template-choice')]; all.filter(b => !b.classList.contains('af16-simple'))[1].click(); createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 500)); select(null); });
    const r = await app.eval(() => model.nodes.filter(n => !n.afSym && !n.afShape && !n.afConn && n.partNumber).map(n => {
      const id = n.id, w = size(n).w, h = size(n).h; window.afTextDir.set(id, 'v');
      const m = model.nodes.find(x => x.id === id), ok = m.afTextDir === 'v' && size(m).w === w && size(m).h === h, msg = document.getElementById('notice').textContent;
      // the name shrinks to fit; when even the smallest size is too long the notice asks to make the block taller
      const room = window.afTextDir.room(id), fits = room.len <= room.room + 1, want = fits ? '文字改為直書。' : '文字改為直書；名稱比方塊長，請把方塊拉高。';
      const el = document.getElementById(id), box = el.getBoundingClientRect();
      const inside = !fits || [...el.querySelectorAll(':scope > .head > *, :scope > .part-number')].every(t => { const b = t.getBoundingClientRect(); return !b.height || (b.left >= box.left - 1 && b.right <= box.right + 1 && b.top >= box.top - 1 && b.bottom <= box.bottom + 1); });
      window.afTextDir.set(id, 'h'); return ok && msg === want && inside ? 'ok' : n.partNumber + ':' + msg + (inside ? '' : ' (outside)');
    }));
    expect(r.length).toBeGreaterThan(5);
    expect(r.filter(x => x !== 'ok')).toEqual([]);
  });
});
