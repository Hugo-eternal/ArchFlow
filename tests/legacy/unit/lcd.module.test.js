// module: designs:function — v2-fix LM1 (docs/lcd-module.md §1, §6): the LCD module is one part from the library's
// common blocks (blk_lcd, afSym 'lcd'): glass frame, active area with the diagonal and its size, a name made from the
// size until edited (with "back to automatic"), an optional subtitle, size quick values, portrait / landscape and R
// (turn 90° clockwise: the glass edge moves to the next side, text stays upright). Saved as n.afLcd; exports draw it.
// Scale (user request 2026-12-02): the corner handle or the panel's 比例 scales the whole module proportionally (50–300%).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const insert = app => app.eval(() => {
  const v = document.getElementById('view').getBoundingClientRect();
  const ok = window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 });
  const n = model.nodes.find(x => x.afSym === 'lcd');
  return { ok, n: n && JSON.parse(JSON.stringify(n)), count: model.nodes.length };
});
const glyph = (app, id) => app.eval(id => {
  const g = document.getElementById(id)?.querySelector('.af24-glyph'); if (!g) return null;
  const t = c => g.querySelector('.' + c)?.textContent ?? null;
  return { name: t('lcd-name'), sub: t('lcd-sub'), inch: t('lcd-inch'), aa: !!g.querySelector('.lcd-aa'), diag: !!g.querySelector('.lcd-diag'), vb: g.getAttribute('viewBox') };
}, id);

describe('LCD module (LM1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('is listed among the common blocks and inserts as one part with the defaults, clear of other content', async () => {
    await app.createProject('function', { examples: true });
    const listed = await app.eval(() => { const i = window.afLib.items.find(x => x.id === 'blk_lcd'); return i && [i.cat, i.zh, i.en]; });
    expect(listed).toEqual(['blk', 'LCD 模組', 'LCD module']);
    const before = await app.eval(() => model.nodes.length);
    const r = await insert(app);
    expect(r.ok).toBe(true);
    expect(r.count).toBe(before + 1);
    expect(r.n.afLcd).toMatchObject({ inch: 12.9, name: '', nameAuto: true, sub: '', orient: 'v', side: 'l', aa: true, scale: 1 }); // LM2 adds the ICs and connectors (lcd.drivers)
    expect(r.n.partNumber).toBe('12.9 inch Display');
    const g0 = await app.eval(id => window.afLcd.geom(model.nodes.find(x => x.id === id)).panel, r.n.id);
    expect(g0.h).toBeGreaterThan(g0.w); // portrait glass
    const overlap = await app.eval(id => { const n = model.nodes.find(x => x.id === id); return model.nodes.filter(o => o !== n).some(o => { const z = size(o); return n.x < o.x + z.w && o.x < n.x + n.w && n.y < o.y + z.h && o.y < n.y + n.h; }); }, r.n.id);
    expect(overlap).toBe(false);
    expect(await glyph(app, r.n.id)).toMatchObject({ name: '12.9 inch Display', sub: null, inch: '12.9"', aa: true, diag: true });
    expect(await app.eval(() => document.getElementById('notice').textContent)).toMatch(/^已加入 LCD 模組/);
  });

  it('the panel edits name, subtitle, size, orientation and the active area; the name follows the size until edited', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), n = model.nodes.find(x => x.afSym === 'lcd'), out = {};
      // room to grow to 40": right of everything else (where the insert lands depends on the example's layout, SF6)
      n.x = Math.max(...model.nodes.filter(o => o !== n).map(o => o.x + size(o).w)) + 200; n.y = 0; render(); commit();
      select({ type: 'node', id: n.id }); await wait(300);
      const P = () => document.getElementById('inspector'), field = c => P().querySelector(`.${c} input`), set = async (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('blur')); await wait(150); };
      const btn = t => [...P().querySelectorAll('.af50-lcd-panel button')].find(b => b.textContent.trim() === t);
      out.open = P().querySelector('.af50-lcd-panel')?.open;
      const steps = past.length;
      btn('15.6"').click(); await wait(150); out.size = [n.afLcd.inch, n.partNumber, n.h, past.length - steps];
      await set(field('af50-name'), 'Center Display'); out.named = [n.afLcd.name, n.afLcd.nameAuto, n.partNumber];
      btn('12.3"').click(); await wait(150); out.keep = n.partNumber; // an edited name stays when the size changes
      btn('還原為自動名稱（依尺寸）').click(); await wait(150); out.auto = [n.afLcd.nameAuto, n.partNumber];
      await set(field('af50-sub'), '1920 × 720'); out.sub = [n.afLcd.sub, n.title];
      const inch = P().querySelector('#af50-inch'); inch.value = '99'; inch.dispatchEvent(new Event('change')); await wait(150); out.clamp = n.afLcd.inch;
      inch.value = '10.25'; inch.dispatchEvent(new Event('change')); await wait(150); out.typed = n.afLcd.inch;
      const P0 = window.afLcd.geom(n).panel; btn('橫式').click(); await wait(150); const P1 = window.afLcd.geom(n).panel; out.landscape = [n.afLcd.orient, n.afLcd.side, P1.w === P0.h && P1.h === P0.w];
      const aa = P().querySelector('.af50-aa input'); aa.click(); await wait(150); out.aaOff = n.afLcd.aa;
      return out;
    });
    expect(r.open).toBe(true);
    expect(r.size[0]).toBe(15.6); expect(r.size[1]).toBe('15.6 inch Display'); expect(r.size[3]).toBe(1);
    expect(r.named).toEqual(['Center Display', false, 'Center Display']);
    expect(r.keep).toBe('Center Display');
    expect(r.auto).toEqual([true, '12.3 inch Display']);
    expect(r.sub).toEqual(['1920 × 720', '1920 × 720']);
    expect(r.clamp).toBe(40);
    expect(r.typed).toBe(10.25);
    expect(r.landscape).toEqual(['h', 'l', true]);
    expect(r.aaOff).toBe(false);
    const id = await app.eval(() => model.nodes.find(x => x.afSym === 'lcd').id);
    expect(await glyph(app, id)).toMatchObject({ name: '10.25 inch Display', sub: '1920 × 720', aa: false, diag: false, inch: null });
  });

  it('the panel is grouped (面板 open by default, the others closed, remembered); LM12c: 進階 boxes, evaluation up front', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), n = model.nodes.find(x => x.afSym === 'lcd');
      n.afLcd.bl = { ...n.afLcd.bl, type: 'direct' }; window.afLcd.layout(n); render(); select({ type: 'node', id: n.id }); await wait(250);
      const groups = () => [...document.querySelectorAll('#inspector .af50-group')].map(d => [d.querySelector('summary').textContent, d.open]);
      const g0 = groups(); document.querySelector('#inspector .af50-group[data-lcd-group="ic"]').open = true; await wait(50);
      select(null); await wait(100); select({ type: 'node', id: n.id }); await wait(250); const g1 = groups();
      document.querySelector('#inspector .af50-group[data-lcd-group="ic"]').open = false; await wait(50);
      const P = document.getElementById('inspector'), adv = k => P.querySelector(`[data-lcd-adv="${k}"]`), bl = P.querySelector('[data-lcd-group="bl"] > .af50-gbody');
      const order = [...bl.children].map(c => c.classList.contains('af50-eval') ? 'eval' : c.querySelector?.('[aria-label="型式"]') ? 'type' : '').filter(Boolean);
      return { g0, g1, advs: ['panel', 'ic', 'fpc', 'bl'].map(k => [k, !!adv(k), adv(k)?.open]), vfInAdv: [...adv('bl').querySelectorAll('.af50-num')].some(f => f.textContent.startsWith('Vf')), lvdsInAdv: !!adv('fpc').querySelector('[aria-label="LVDS 輸入"]'), scaleInAdv: !!adv('panel').querySelector('#af50-scale'), order, turn: P.querySelector('.af50-turn')?.textContent };
    });
    expect(r.g0).toEqual([['面板', true], ['驅動 IC', false], ['FPC 與連接器', false], ['背光', false]]);
    expect(r.g1[1]).toEqual(['驅動 IC', true]);
    expect(r.advs).toEqual([['panel', true, false], ['ic', true, false], ['fpc', true, false], ['bl', true, false]]);
    expect(r).toMatchObject({ vfInAdv: true, lvdsInAdv: true, scaleInAdv: true, order: ['type', 'eval'], turn: '↻ 90°' });
    await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd.bl = { ...n.afLcd.bl, type: 'none' }; window.afLcd.layout(n); render(); commit(); });
  });

  it('R turns it clockwise: orientation flips, the glass edge moves l → t → r → b, the glass keeps its centre, one undo step each', async () => {
    const r = await app.eval(() => {
      const n = model.nodes.find(x => x.afSym === 'lcd'); select({ type: 'node', id: n.id });
      const seen = [], c = () => { const p = window.afLcd.geom(n).panel; return [n.x + p.x + p.w / 2, n.y + p.y + p.h / 2]; }, c0 = c(), steps = past.length;
      for (let i = 0; i < 4; i++) { window.afLib.rotate(); seen.push(n.afLcd.orient + n.afLcd.side); }
      const c1 = c(); return { can: window.afLib.canRotate(), seen, moved: Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), steps: past.length - steps };
    });
    expect(r.can).toBe(true);
    expect(r.seen).toEqual(['vt', 'hr', 'vb', 'hl']);
    expect(r.moved).toBe(0);
    expect(r.steps).toBe(4);
  });

  it('scales proportionally: the corner handle (top-left kept, one undo step) and the panel field; R keeps the scale', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), n = model.nodes.find(x => x.afSym === 'lcd'), out = {};
      // room to grow: move it right of everything else
      n.x = Math.max(...model.nodes.filter(o => o !== n).map(o => o.x + size(o).w)) + 1500; n.y = 0; render(); commit(); // the glass keeps its centre: at 300% the module grows a long way
      select({ type: 'node', id: n.id }); await wait(300);
      const G = () => window.afLcd.geom(n).panel, ratio = () => G().w / G().h, w0 = G().w, h0 = G().h, x0 = n.x, y0 = n.y, r0 = ratio(), steps = past.length; // the glass scales; the connector pitch stays on the grid
      const font = () => +document.getElementById(n.id).querySelector('.lcd-name').getAttribute('font-size');
      const f0 = font(), handle = () => document.getElementById(n.id).querySelector('.af50-resize'), b = handle().getBoundingClientRect();
      out.handle = getComputedStyle(handle()).display !== 'none' && b.width > 0;
      // the block is redrawn while dragging, so each event goes to the current handle (a real pointer is captured by the window)
      const ev = (t, x, y) => handle().dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerId: 1 }));
      ev('pointerdown', b.x + 5, b.y + 5);
      const wh = n.w / n.h; /* LM13a: the connectors grow too, so the live ratio changes during the drag; steer along the start diagonal */ for (let i = 1; i <= 5; i++) { ev('pointermove', b.x + 5 + i * 20 * camera.z * wh, b.y + 5 + i * 20 * camera.z); await wait(30); }
      ev('pointerup', b.x, b.y); await wait(400);
      out.drag = { scale: n.afLcd.scale, grew: G().w > w0 && G().h > h0, ratio: Math.abs(ratio() - r0) / r0 < 0.1, /* the glass stays on the grid (sides rounded to it), so the ratio moves a little */ corner: [n.x - x0, n.y - y0], steps: past.length - steps, font: font() > f0, sel: selection?.id === n.id };
      const field = v => { const i = document.getElementById('inspector').querySelector('#af50-scale'); i.value = v; i.dispatchEvent(new Event('change')); };
      field('500'); await wait(150); out.max = n.afLcd.scale;
      field('150'); await wait(150); out.field = n.afLcd.scale;
      window.afLib.rotate(); out.turned = n.afLcd.scale; window.afLib.rotate(); window.afLib.rotate(); window.afLib.rotate();
      return out;
    });
    expect(r.handle).toBe(true);
    expect(r.drag.scale).toBeGreaterThan(1.3);
    expect(r.drag).toMatchObject({ grew: true, ratio: true, corner: [0, 0], steps: 1, font: true, sel: true });
    expect(r.max).toBe(3);
    expect(r.field).toBe(1.5);
    expect(r.turned).toBe(1.5);
  });

  it('is saved and reopened with its settings, and the SVG export draws it', async () => {
    await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); Object.assign(n.afLcd, { name: 'Cluster', nameAuto: false, aa: true }); window.afLcd.layout(n); render(); commit(); });
    const svg = await app.eval(() => exportSvgDocument(false).source);
    expect(svg).toContain('Cluster');
    expect(svg).toContain('class="lcd-glass"');
    const saved = await app.eval(() => projectData());
    app.page.on('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(800);
    const r = await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); return n && { a: n.afLcd, name: n.partNumber, w: n.w, h: n.h }; });
    expect(r.a).toMatchObject({ inch: 10.25, name: 'Cluster', nameAuto: false, sub: '1920 × 720', orient: 'h', side: 'l', aa: true, scale: 1.5 });
    expect(r.name).toBe('Cluster');
    expect(await app.eval(() => { const p = window.afLcd.geom(model.nodes.find(x => x.afSym === 'lcd')).panel; return p.w > p.h; })).toBe(true);
  });

  it('works in the power view and in English', async () => {
    const p = await app.eval(async () => { const errs = []; const n = model.nodes.find(x => x.afSym === 'lcd'); try { window.afView.switchTo('power'); render(); } catch (e) { errs.push(e.message); } await new Promise(r => setTimeout(r, 200)); return { errs, drawn: !!document.getElementById(n.id)?.querySelector('.af24-glyph .lcd-glass') }; });
    expect(p).toEqual({ errs: [], drawn: true });
    const en = await openApp({ locale: 'en' });
    try {
      await en.createProject('function', { examples: false });
      const r = await insert(en);
      expect(r.ok).toBe(true);
      expect(r.n.partNumber).toBe('12.9 inch Display');
      expect(await en.eval(() => document.getElementById('notice').textContent)).toMatch(/^LCD module added/);
      expect(en.errors ?? []).toEqual([]);
    } finally { await en.close(); }
  });
});
