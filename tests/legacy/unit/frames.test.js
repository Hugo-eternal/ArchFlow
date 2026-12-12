// module: designs:function — area frames (af40). v2-fix F1: a move the engine refuses must not be
// reported as done, and the overlap is shown while dragging.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import { openApp } from '../../helpers/load-app.js';

/** Put a frame around the given nodes (all nodes when ids is null) and return the screen centre of its tab. */
async function frameAround(app, ids) {
  await app.eval(ids => {
    const ns = model.nodes.filter(n => !ids || ids.includes(n.id));
    const x0 = Math.min(...ns.map(n => n.x)) - 20, y0 = Math.min(...ns.map(n => n.y)) - 40;
    const x1 = Math.max(...ns.map(n => n.x + n.w)) + 20, y1 = Math.max(...ns.map(n => n.y + n.h)) + 20;
    model.afFrames = [{ id: 'frT', title: 'T', x: x0, y: y0, w: x1 - x0, h: y1 - y0, style: 'dash', color: 'teal' }];
    render(); commit();
  }, ids);
  await app.page.waitForTimeout(200);
  const box = await app.page.locator('#af40-frames .af40-frame[data-id="frT"] .af40-tab').boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Drag out a frame on a 300×200 px patch of empty canvas (drawing mode must be on). */
async function drawFrame(app) {
  const spot = await app.eval(() => {
    const v = document.getElementById('view').getBoundingClientRect();
    const free = (x, y) => { const e = document.elementFromPoint(x, y); return e && document.getElementById('view').contains(e) && !e.closest('.node,.free-text,.zoomtools,.af40-frame,[data-port]'); };
    for (let y = v.top + 40; y < v.bottom - 240; y += 40)
      for (let x = v.left + 40; x < v.right - 340; x += 40)
        if ([[0, 0], [300, 0], [0, 200], [300, 200], [150, 100]].every(([dx, dy]) => free(x + dx, y + dy))) return { x, y };
    return null;
  });
  expect(spot).not.toBeNull();
  await app.page.mouse.move(spot.x, spot.y);
  await app.page.mouse.down();
  await app.page.mouse.move(spot.x + 300, spot.y + 200, { steps: 5 });
  await app.page.mouse.up();
}

const notice = app => app.page.locator('#notice').textContent();

// One page for the whole file (every test creates its own project): 10 app loads → 1 (VS2, about 9 s of CPU).
let shared = null;
const sharedApp = () => (shared ??= openApp());
afterAll(async () => { await (await shared)?.close(); });

describe('area frame move (F1)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });

  it('a refused move keeps the engine reason, shows a warning while dragging and leaves the diagram unchanged', async () => {
    await app.createProject('function');
    const { a, b, z } = await app.eval(() => {
      const [a, b] = [...model.nodes].sort((p, q) => p.x - q.x || p.y - q.y);
      return { a: { id: a.id, x: a.x, y: a.y }, b: { id: b.id, x: b.x, y: b.y }, z: camera.z };
    });
    const tab = await frameAround(app, [a.id]);
    const before = await app.eval(() => JSON.stringify({ nodes: model.nodes, frames: model.afFrames }));
    const steps = await app.eval(() => past.length);

    // drag the frame so block a lands on block b
    const to = { x: tab.x + (b.x - a.x) * z, y: tab.y + (b.y - a.y) * z };
    await app.page.mouse.move(tab.x, tab.y);
    await app.page.mouse.down();
    await app.page.mouse.move((tab.x + to.x) / 2, (tab.y + to.y) / 2, { steps: 4 });
    await app.page.mouse.move(to.x, to.y, { steps: 4 });
    expect(await app.page.locator('#af40-frames .af40-frame[data-id="frT"]').getAttribute('class')).toContain('af40-bad');
    expect(await notice(app)).toContain('重疊');
    await app.page.mouse.up();
    await app.page.waitForTimeout(200);

    const msg = await notice(app);
    expect(msg).toContain('未套用');
    expect(msg).not.toContain('已移動');
    expect(await app.eval(() => JSON.stringify({ nodes: model.nodes, frames: model.afFrames }))).toBe(before);
    expect(await app.eval(() => past.length)).toBe(steps);
    expect(app.errors).toEqual([]);
  });

  it('a move that is applied says so, is one undo step and has no warning', async () => {
    await app.createProject('function');
    const tab = await frameAround(app, null);
    const r0 = await app.eval(() => ({ x: model.nodes[0].x, steps: past.length, z: camera.z }));
    await app.page.mouse.move(tab.x, tab.y);
    await app.page.mouse.down();
    await app.page.mouse.move(tab.x + 100 * r0.z, tab.y, { steps: 6 });
    expect(await app.page.locator('#af40-frames .af40-frame[data-id="frT"]').getAttribute('class')).not.toContain('af40-bad');
    await app.page.mouse.up();
    await app.page.waitForTimeout(200);
    expect(await notice(app)).toContain('已移動區域框');
    const r1 = await app.eval(() => ({ x: model.nodes[0].x, steps: past.length }));
    expect(r1.x).toBeGreaterThan(r0.x);
    expect(r1.steps).toBe(r0.steps + 1);
    expect(app.errors).toEqual([]);
  });
});

describe('area frame drawing hint (F4)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });
  const HINT = '在畫布上拖曳畫出區域框';

  it('drawing a frame replaces the hint', async () => {
    await app.createProject('function');
    await app.eval(() => window.afFrames.startDraw());
    expect(await notice(app)).toContain(HINT);
    await drawFrame(app);
    await app.page.waitForTimeout(200);
    expect(await app.eval(() => (model.afFrames || []).length)).toBe(1);
    const msg = await notice(app);
    expect(msg).not.toContain(HINT);
    expect(msg).toContain('已新增區域框');
  });

  it('Esc and toggling the command off cancel with a message', async () => {
    await app.createProject('function');
    await app.eval(() => window.afFrames.startDraw());
    await app.page.keyboard.press('Escape');
    expect(await notice(app)).toBe('已取消畫區域框。');
    await app.eval(() => { window.afFrames.startDraw(); window.afFrames.startDraw(); });
    expect(await notice(app)).toBe('已取消畫區域框。');
    expect(await app.eval(() => document.body.classList.contains('af40-drawing'))).toBe(false);
  });
});

describe('new area frame is one undo step (F3)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });

  for (const [how, key, title] of [['named with Enter', 'Enter', '電源區'], ['naming cancelled with Esc', 'Escape', null]]) {
    it(`draw + ${how}: one step, and one undo removes the frame`, async () => {
      await app.createProject('function');
      const p0 = await app.eval(() => past.length);
      await app.eval(() => window.afFrames.startDraw());
      await drawFrame(app);
      await app.page.waitForTimeout(150);
      if (title) await app.page.keyboard.type(title);
      await app.page.keyboard.press(key);
      await app.page.waitForTimeout(150);
      const r = await app.eval(() => ({ steps: past.length, frames: (model.afFrames || []).map(f => f.title) }));
      expect(r.steps).toBe(p0 + 1);
      expect(r.frames).toEqual([title || '區域 1']);
      await app.eval(() => undo());
      expect(await app.eval(() => (model.afFrames || []).length)).toBe(0);
      expect(app.errors).toEqual([]);
    });
  }
});

describe('frames do not cut through blocks (F5)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });
  // ids of blocks the frame border crosses (partly inside), and of blocks fully inside
  const cutAndInside = () => app.eval(() => {
    const f = model.afFrames[0], out = { cut: [], inside: [] };
    for (const n of model.nodes) {
      const s = size(n), hit = n.x < f.x + f.w && n.x + s.w > f.x && n.y < f.y + f.h && n.y + s.h > f.y;
      const inside = n.x >= f.x && n.y >= f.y && n.x + s.w <= f.x + f.w && n.y + s.h <= f.y + f.h;
      if (inside) out.inside.push(n.id); else if (hit) out.cut.push(n.id);
    }
    return out;
  });

  it('with a block selected, the frame command frames it in one step', async () => {
    await app.createProject('function');
    const id = await app.eval(() => { const n = model.nodes[0]; select({ type: 'node', id: n.id }); return n.id; });
    const p0 = await app.eval(() => past.length);
    await app.eval(() => window.afFrames.startDraw());
    await app.page.keyboard.press('Enter');
    await app.page.waitForTimeout(150);
    expect(await app.eval(() => ({ n: (model.afFrames || []).length, drawing: window.afFrames.drawing(), sel: window.afFrames.selected() === model.afFrames[0].id })))
      .toEqual({ n: 1, drawing: false, sel: true });
    const r = await cutAndInside();
    expect(r.inside).toContain(id);
    expect(r.cut).toEqual([]);
    expect(await app.eval(() => past.length)).toBe(p0 + 1);
    expect(app.errors).toEqual([]);
  });

  it('FB7: with several blocks selected, the frame command (or the panel button) frames them all in one step', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => { const ids = model.nodes.slice(0, 3).map(n => n.id); window.afMulti.set(ids); return ids; });
    const p0 = await app.eval(() => past.length);
    await app.eval(async () => { inspector(); await new Promise(r => setTimeout(r, 30)); [...document.querySelectorAll('#v2fMulti button')].find(b => b.textContent === '加區域框').click(); });
    await app.page.keyboard.press('Enter');
    await app.page.waitForTimeout(150);
    expect(await app.eval(() => ({ n: (model.afFrames || []).length, drawing: window.afFrames.drawing(), multi: window.afMulti.size() }))).toEqual({ n: 1, drawing: false, multi: 0 });
    const r = await cutAndInside();
    for (const id of ids) expect(r.inside).toContain(id);
    expect(r.cut).toEqual([]);
    expect(await app.eval(() => past.length)).toBe(p0 + 1);
    expect(app.errors).toEqual([]);
  });

  it('a drawn frame whose border crosses a block grows to include it', async () => {
    await app.createProject('function');
    await app.eval(() => select(null));
    const box = await app.eval(() => { const n = model.nodes[0], r = document.getElementById(n.id).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, id: n.id }; });
    await app.eval(() => window.afFrames.startDraw());
    // from above the middle of the block to below-right of it: the left border would cut the block
    await app.page.mouse.move((box.l + box.r) / 2, box.t - 50);
    await app.page.mouse.down();
    await app.page.mouse.move(box.r + 40, box.b + 50, { steps: 5 });
    await app.page.mouse.up();
    await app.page.waitForTimeout(150);
    await app.page.keyboard.press('Enter');
    const r = await cutAndInside();
    expect(r.inside).toContain(box.id);
    expect(r.cut).toEqual([]);
    expect(await notice(app)).toMatch(/擴大到完整包住 \d+ 個被框線切過的方塊/);
    expect(app.errors).toEqual([]);
  });
});

describe('area frame keyboard (F6)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });

  it('the tab is focusable, Enter selects, arrows move the frame with its contents', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => [...model.nodes].sort((p, q) => p.x - q.x).map(n => n.id));
    await app.eval(() => select(null));
    await frameAround(app, [ids[0]]);
    await app.eval(() => window.afFrames.select(null));
    const tab = app.page.locator('#af40-frames .af40-frame[data-id="frT"] .af40-tab');
    expect(await tab.getAttribute('tabindex')).toBe('0');
    expect(await tab.getAttribute('aria-label')).toBe('區域框：T');
    await tab.focus();
    await app.page.keyboard.press('Enter');
    expect(await app.eval(() => window.afFrames.selected())).toBe('frT');
    // focus survives the redraw that selecting causes
    expect(await app.eval(() => document.activeElement?.closest('.af40-frame')?.dataset.id)).toBe('frT');

    const step = await app.eval(() => Number(model.afGrid?.size) || 10);
    const before = await app.eval(id => ({ f: { ...model.afFrames[0] }, n: { ...model.nodes.find(n => n.id === id) }, steps: past.length }), ids[0]);
    await app.page.keyboard.press('ArrowDown');
    await app.page.waitForTimeout(100);
    const after = await app.eval(id => ({ f: { ...model.afFrames[0] }, n: { ...model.nodes.find(n => n.id === id) }, steps: past.length }), ids[0]);
    expect(after.f.y - before.f.y).toBe(step);
    expect(after.n.y - before.n.y).toBe(step);
    expect(after.f.x).toBe(before.f.x);
    expect(after.steps).toBe(before.steps + 1);
    expect(await notice(app)).toContain('已移動區域框');
    await app.eval(() => undo());
    expect(await app.eval(id => model.nodes.find(n => n.id === id).y, ids[0])).toBe(before.n.y);
    expect(app.errors).toEqual([]);
  });

  it('an arrow move into another block is refused with the engine reason', async () => {
    await app.createProject('function');
    const [a, b] = await app.eval(() => [...model.nodes].sort((p, q) => p.x - q.x).slice(0, 2).map(n => ({ id: n.id, x: n.x, w: n.w })));
    await app.eval(() => select(null));
    await frameAround(app, [a.id]);
    await app.eval(() => window.afFrames.select('frT'));
    await app.eval(() => document.querySelector('#af40-frames .af40-tab').focus());
    const gap = b.x - (a.x + a.w);
    const steps = Math.ceil((gap + 10) / 50);
    const p0 = await app.eval(() => past.length);
    let refused = false;
    for (let i = 0; i < steps + 2 && !refused; i++) {
      await app.page.keyboard.press('Shift+ArrowRight');
      refused = (await notice(app)).includes('未套用');
    }
    expect(refused).toBe(true);
    const r = await app.eval(id => { const n = model.nodes.find(x => x.id === id); return n.x; }, a.id);
    expect(r + a.w).toBeLessThanOrEqual(b.x);
    expect(await app.eval(() => past.length)).toBeLessThan(p0 + steps + 2);
    expect(app.errors).toEqual([]);
  });
});

describe('frame export (F8)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });
  const exportTab = () => app.eval(() => {
    const doc = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml');
    const g = doc.querySelector('.af40-export'), rects = g ? [...g.querySelectorAll('rect')] : [], text = g?.querySelector('text');
    const r = rects[1];
    return r ? { x: +r.getAttribute('x'), y: +r.getAttribute('y'), w: +r.getAttribute('width'), h: +r.getAttribute('height'), text: text?.textContent } : null;
  });

  it('the exported name tab matches the on-screen tab', async () => {
    await app.createProject('function');
    const screen = await app.eval(() => {
      const n = model.nodes[0]; model.afFrames = [{ id: 'frT', title: '電源區 Power', x: n.x - 20, y: n.y - 40, w: 300, h: 200 }]; render();
      const r = document.querySelector('.af40-tab').getBoundingClientRect(), v = document.getElementById('view').getBoundingClientRect();
      return { x: (r.left - v.left - camera.x) / camera.z, y: (r.top - v.top - camera.y) / camera.z, w: r.width / camera.z, h: r.height / camera.z };
    });
    const tab = await exportTab();
    expect(tab.text).toBe('電源區 Power');
    for (const k of ['x', 'y', 'w', 'h']) expect(Math.abs(tab[k] - screen[k])).toBeLessThan(1.5);
  });

  it('a frame that is not on screen still exports its name; long names are shortened', async () => {
    await app.createProject('function');
    await app.eval(() => { const n = model.nodes[0]; model.afFrames = [{ id: 'frT', title: '很長的區域框名稱'.repeat(6), x: n.x - 20, y: n.y - 40, w: 200, h: 200 }]; render(); document.getElementById('af40-frames').replaceChildren(); });
    const tab = await exportTab();
    expect(tab).not.toBeNull();
    expect(tab.text.endsWith('…')).toBe(true);
    expect(tab.w).toBeLessThanOrEqual(200 - 35);
    expect(app.errors).toEqual([]);
  });
});

// v2-fix F7 (user decision 2026-11-28): applying an organize preview refits each frame around its blocks
describe('organize preview and frames (F7)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });
  const done = () => app.page.waitForFunction(() => /完成/.test(document.getElementById('v4Status').textContent), null, { timeout: 60000 });
  async function openScrambledWithFrame() {
    await app.createProject('function');
    app.page.on('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 's.json', mimeType: 'application/json', buffer: fs.readFileSync('tests/golden/layout/scrambled.project.json') });
    await app.page.waitForTimeout(800);
    // a frame around the two left-most blocks
    return app.eval(() => {
      const ns = [...model.nodes].sort((a, b) => a.x - b.x).slice(0, 2), s = ns.map(n => ({ x: n.x, y: n.y, w: size(n).w, h: size(n).h }));
      const x0 = Math.min(...s.map(b => b.x)) - 20, y0 = Math.min(...s.map(b => b.y)) - 40, x1 = Math.max(...s.map(b => b.x + b.w)) + 20, y1 = Math.max(...s.map(b => b.y + b.h)) + 20;
      model.afFrames = [{ id: 'frT', title: 'T', x: x0, y: y0, w: x1 - x0, h: y1 - y0, style: 'dash', color: 'teal' }];
      render(); commit();
      return { ids: ns.map(n => n.id), frame: { ...model.afFrames[0] } };
    });
  }
  async function apply(choice) {
    await app.eval(() => autoArrange()); await done();
    if (choice === 'layered') { await app.page.selectOption('#v4Mode', 'layout'); await app.page.waitForTimeout(300); await done(); }
    await app.eval(re => { const b = [...document.querySelectorAll('#v4Choices input,#v4Choices button')].find(e => new RegExp(re).test(e.value || e.textContent)); b.click(); }, choice === 'layered' ? '依連接關係分層' : '整理線路');
    await app.page.waitForTimeout(300);
    await app.eval(() => document.getElementById('v4Apply').click());
    await app.page.waitForTimeout(400);
  }
  const state = ids => app.eval(ids => {
    const f = model.afFrames[0], bs = ids.map(id => { const n = model.nodes.find(x => x.id === id); return { x: n.x, y: n.y, w: size(n).w, h: size(n).h }; });
    return { f: { x: f.x, y: f.y, w: f.w, h: f.h }, inside: bs.every(b => b.x >= f.x && b.y >= f.y && b.x + b.w <= f.x + f.w && b.y + b.h <= f.y + f.h), bs, steps: past.length };
  }, ids);

  it('blocks moved by a layered layout: the frame follows and wraps them tightly, in the same undo step', async () => {
    const { ids, frame } = await openScrambledWithFrame();
    const p0 = await app.eval(() => past.length);
    await apply('layered');
    const r = await state(ids);
    expect(r.inside).toBe(true);
    expect(r.f).not.toEqual({ x: frame.x, y: frame.y, w: frame.w, h: frame.h });
    // tight: 20 px around, 30 px above (the name tab), on a 10 px grid
    expect(r.f.x).toBe(Math.floor((Math.min(...r.bs.map(b => b.x)) - 20) / 10) * 10);
    expect(r.f.y).toBe(Math.floor((Math.min(...r.bs.map(b => b.y)) - 30) / 10) * 10);
    expect(await notice(app)).toContain('1 個區域框已重新貼合框內方塊');
    expect(r.steps).toBe(p0 + 1);
    await app.eval(() => undo());
    expect(await app.eval(() => { const f = model.afFrames[0]; return { x: f.x, y: f.y, w: f.w, h: f.h }; })).toEqual({ x: frame.x, y: frame.y, w: frame.w, h: frame.h });
    expect(app.errors).toEqual([]);
  });

  it('a routes-only proposal (blocks unchanged) leaves the frame as drawn', async () => {
    const { ids, frame } = await openScrambledWithFrame();
    // RT3 → 整理線路 instead of 逐條改善; AX3 (wire names now avoid blocks on the canvas): this diagram has nothing left
    // for routes mode with grid wiring on, and with it off applying a routes-only proposal is cancelled (「路徑與預覽不同」,
    // an older problem listed as RT5). So the refit the apply step runs (afFrames.refitAfterLayout, same call) is
    // checked directly: with the blocks where they were, no frame changes and nothing is reported.
    const r = await app.eval(() => { const before = JSON.parse(JSON.stringify(model)); for (const e of model.edges) e.manual = null; const n = window.afFrames.refitAfterLayout(before); render(); return n; });
    expect(r).toBe(0);
    expect((await state(ids)).f).toEqual({ x: frame.x, y: frame.y, w: frame.w, h: frame.h });
  });
});

describe('area frame corner resize (F9c)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });

  it('a corner dragged into a block grows the frame to include that block', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => [...model.nodes].sort((p, q) => p.x - q.x).map(n => n.id));
    await app.eval(() => select(null));
    await frameAround(app, [ids[0]]);
    await app.eval(() => window.afFrames.select('frT'));
    await app.page.waitForTimeout(150);
    const target = await app.eval(id => { const n = model.nodes.find(x => x.id === id), f = model.afFrames[0]; return { mid: n.x + size(n).w / 2, right: f.x + f.w, z: camera.z }; }, ids[1]);
    const h = await app.page.locator('#af40-frames .af40-frame[data-id="frT"] .af40-h[data-c="se"]').boundingBox();
    // drag the south-east corner to the middle of the next block
    await app.page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
    await app.page.mouse.down();
    await app.page.mouse.move(h.x + h.width / 2 + (target.mid - target.right) * target.z, h.y + h.height / 2, { steps: 6 });
    await app.page.mouse.up();
    await app.page.waitForTimeout(150);
    const r = await app.eval(id => { const n = model.nodes.find(x => x.id === id), f = model.afFrames[0]; return { inside: n.x >= f.x && n.x + size(n).w <= f.x + f.w }; }, ids[1]);
    expect(r.inside).toBe(true);
    expect(await notice(app)).toMatch(/擴大到完整包住 1 個被框線切過的方塊/);
    expect(app.errors).toEqual([]);
  });
});

describe('frame members are marked (F9a)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });

  it('selecting a frame outlines exactly the blocks inside it; deselecting clears the marks', async () => {
    await app.createProject('function');
    const ids = await app.eval(() => [...model.nodes].sort((p, q) => p.x - q.x).map(n => n.id));
    await app.eval(() => select(null));
    await frameAround(app, [ids[0]]);
    const marked = () => app.eval(() => [...document.querySelectorAll('#blocks .af40-member')].map(el => el.id));
    expect(await marked()).toEqual([]);
    await app.eval(() => window.afFrames.select('frT'));
    expect(await marked()).toEqual([ids[0]]);
    expect(await app.eval(id => getComputedStyle(document.getElementById(id)).outlineStyle, ids[0])).toBe('dashed');
    await app.eval(() => window.afFrames.select(null));
    expect(await marked()).toEqual([]);
    expect(app.errors).toEqual([]);
  });
});

describe('refused frame move names the blocks in the way (F9b)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); });

  it('while dragging onto a block, that block is marked and the tab says how many would overlap; release clears it', async () => {
    await app.createProject('function');
    const { a, b, z } = await app.eval(() => {
      const [a, b] = [...model.nodes].sort((p, q) => p.x - q.x || p.y - q.y);
      return { a: { id: a.id, x: a.x, y: a.y }, b: { id: b.id, x: b.x, y: b.y }, z: camera.z };
    });
    await app.eval(() => select(null));
    const tab = await frameAround(app, [a.id]);
    await app.page.mouse.move(tab.x, tab.y);
    await app.page.mouse.down();
    await app.page.mouse.move(tab.x + (b.x - a.x) * z, tab.y + (b.y - a.y) * z, { steps: 8 });
    const during = await app.eval(() => ({ hits: [...document.querySelectorAll('#blocks .af40-hit')].map(e => e.id), warn: document.querySelector('#af40-frames .af40-frame[data-id="frT"] .af40-tab')?.dataset.warn }));
    expect(during.hits).toContain(b.id);
    expect(during.warn).toMatch(/^會重疊 \d+ 個方塊$/);
    await app.page.mouse.up();
    await app.page.waitForTimeout(150);
    const after = await app.eval(() => ({ hits: document.querySelectorAll('#blocks .af40-hit').length, warn: document.querySelector('#af40-frames .af40-frame[data-id="frT"] .af40-tab')?.dataset.warn ?? null }));
    expect(after).toEqual({ hits: 0, warn: null });
    expect(app.errors).toEqual([]);
  });
});
