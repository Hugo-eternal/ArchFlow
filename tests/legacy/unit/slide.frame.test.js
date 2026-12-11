// module: export — v2-fix SF1: the slide frame. A dashed rectangle on the canvas shows one slide (16:9, 4:3, A4
// landscape/portrait or a custom size in cm), fitted to the content exactly like the export dialog places the
// diagram on a page; the export dialog offers a "Slide frame" page; the label gives the smallest text in pt on the
// real slide. Saved with the design; one undo step; off by default. CR4: a frame without a position (old file,
// template) is placed in the newest undo state too, so undoing an edit does not move it. CR5: the frame is measured
// again (a full export) only when the drawing, the language or the fonts changed.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

for (const locale of ['zh-Hant', 'en']) {
  describe(`slide frame (SF1, ${locale})`, () => {
    let app;
    beforeAll(async () => { app = await openApp({ locale }); await app.createProject('function'); });
    afterAll(async () => { await app?.close(); });

    it('off by default: no frame, panel shows the switch unchecked, no export option', async () => {
      const r = await app.eval(async () => { select(null); await new Promise(res => setTimeout(res, 100)); document.getElementById('exportBtn').click(); const o = document.getElementById('v2fSlideOpt'); document.getElementById('exportDialog').close();
        return { frame: !!document.getElementById('v2fSlide'), on: document.getElementById('v2fSlideOn')?.checked, opt: !!o, saved: model.afSlide }; });
      expect(r).toEqual({ frame: false, on: false, opt: false, saved: undefined });
    });

    it('turned on (16:9): actual size (SF4) — the frame is 960 x 540 px (1 px = 1 pt) around the content and matches the export; one undo step', async () => {
      const r = await app.eval(() => {
        const before = past.length; document.getElementById('v2fSlideOn').click();
        const f = window.afSlide.rect(), el = document.getElementById('v2fSlide');
        document.getElementById('exportBtn').click(); const page = pageExportDocument(false); document.getElementById('exportDialog').close();
        return { steps: past.length - before, f, page: [page.width, page.height, page.diagramScale], css: [parseFloat(el.style.left), parseFloat(el.style.top), parseFloat(el.style.width), parseFloat(el.style.height)], tag: el.textContent, saved: model.afSlide, w: el.parentElement.id };
      });
      expect(r.steps).toBe(1);
      expect(r.saved).toMatchObject({ on: true, ratio: '16:9' });
      expect(Math.abs(r.saved.x % 10)).toBe(0); expect(Math.abs(r.saved.y % 10)).toBe(0); // SF10: placed (on the grid) in the same undo step
      expect(r.w).toBe('world');
      expect(r.f.page).toEqual([2560, 1440]);
      expect(r.f.w / r.f.h).toBeCloseTo(16 / 9, 3);
      expect(r.f.w).toBeCloseTo(960, 0);
      expect(r.f.scale).toBeCloseTo(r.page[2], 2);
      expect(r.css[2]).toBeCloseTo(r.f.w, 1);
      expect(r.tag).toContain('33.87 × 19.05 cm');
      expect(r.tag).toMatch(/pt/);
    });

    it('fit content (SF1 behaviour, saved as fit: true): the frame contains every block; back to actual size', async () => {
      const r = await app.eval(() => { window.afSlide.set({ fit: true }); const f = window.afSlide.rect(), saved = { ...model.afSlide };
        const inside = model.nodes.every(n => { const s = size(n); return n.x >= f.x && n.y >= f.y && n.x + s.w <= f.x + f.w && n.y + s.h <= f.y + f.h; });
        window.afSlide.set({ fit: false }); return { inside, saved, after: { ...model.afSlide }, w: Math.round(window.afSlide.rect().w) }; });
      expect(r).toMatchObject({ inside: true, saved: { on: true, ratio: '16:9', fit: true }, after: { on: true, ratio: '16:9' }, w: 960 });
      expect(r.saved.x).toBeUndefined();
    });

    it('SF4/SF10/SF11: actual size 1:1 (20 px name = 20 pt); the frame stays put when blocks move; a block outside is flagged and not exported', async () => {
      const r = await app.eval(async () => {
        const keep = JSON.stringify(model), id = model.nodes[0].id; model.nodes = model.nodes.filter(n => n.id === id); model.edges = []; model.texts = []; model.junctions = []; render(); commit();
        window.afSlide.centre(); const a = window.afSlide.draw(); document.getElementById('exportBtn').click(); const page = pageExportDocument(false); document.getElementById('exportDialog').close();
        const one = { scale: a.scale, over: a.over, outside: a.outside, page: page.diagramScale, title: a.titlePt, at: [a.x, a.y] };
        const n2 = clone(model.nodes[0]); n2.id = 'far'; n2.x = model.nodes[0].x + 1600; n2.title = 'FAR-OUT'; n2.partNumber = 'FAR-OUT'; model.nodes.push(n2); render(); commit();
        const b = window.afSlide.draw(), el = document.getElementById('v2fSlide');
        document.getElementById('exportBtn').click(); const p2 = pageExportDocument(false); document.getElementById('exportDialog').close();
        const svg = new DOMParser().parseFromString(p2.source, 'image/svg+xml').documentElement, g = svg.querySelector('g[transform]'), m = /scale\(([\d.]+)\) translate\((-?[\d.]+),(-?[\d.]+)\)/.exec(g.getAttribute('transform'));
        const two = { at: [b.x, b.y], outside: b.outside, over: b.over, w: b.w, warn: el.classList.contains('warn'), tag: el.textContent, farX: m && (n2.x + +m[2]) * +m[1], page: [p2.width, p2.height] };
        model = JSON.parse(keep); render(); commit(); return { one, two };
      });
      expect(r.one.scale).toBeCloseTo(2560 / 960, 3);
      expect(r.one.page).toBeCloseTo(2560 / 960, 3);
      expect(r.one.over).toBe(1);
      expect(r.one.outside).toBe(0);
      expect(r.one.title).toBeCloseTo(20, 0);
      expect(r.two.at).toEqual(r.one.at); // SF10: the frame did not follow the content
      expect(r.two.outside).toBe(1);
      expect(r.two.w).toBeCloseTo(960, 0);
      expect(r.two.warn).toBe(true);
      expect(r.two.tag).toMatch(locale === 'en' ? /1 block\(s\) outside \(not exported\)/ : /框外有 1 個方塊（不會匯出）/);
      expect(r.two.farX).toBeGreaterThan(2560); // SF11: placed past the page's right edge, so not in the image
      expect(r.two.page).toEqual([2560, 1440]);
    });

    it('SF10: drag the label to move the frame (grid, one undo step, Esc cancels); 置中到內容 brings it back; a new size is centred', async () => {
      const r = await app.eval(async () => {
        select(null); window.afSlide.set({ ratio: '16:9' }); await new Promise(res => setTimeout(res, 50)); window.afSlide.draw();
        const el = document.getElementById('v2fSlide'), tag = el.querySelector('.v2f-slide-tag'), a = window.afSlide.rect(), z = camera.z, b0 = tag.getBoundingClientRect();
        const ev = (t, x, y, o = {}) => (t === 'pointerdown' ? tag : window).dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, button: 0, buttons: 1, clientX: x, clientY: y, ...o }));
        const steps = past.length; ev('pointerdown', b0.x + 5, b0.y + 5); ev('pointermove', b0.x + 5 + 123 * z, b0.y + 5 + 47 * z); ev('pointerup', b0.x + 5 + 123 * z, b0.y + 5 + 47 * z);
        const moved = window.afSlide.rect(), dSteps = past.length - steps;
        ev('pointerdown', b0.x + 5, b0.y + 5); ev('pointermove', b0.x + 300, b0.y + 5); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const esc = window.afSlide.draw();
        const btn = !!document.getElementById('v2fSlideCentre'); window.afSlide.centre(); const back = window.afSlide.rect();
        window.afSlide.set({ ratio: '4:3' }); const r43 = window.afSlide.rect(); window.afSlide.set({ ratio: '16:9' });
        return { a: [a.x, a.y], moved: [moved.x, moved.y], dSteps, esc: [esc.x, esc.y], btn, back: [back.x, back.y], saved: [model.afSlide.x, model.afSlide.y], r43: [r43.x, r43.y, r43.w] };
      });
      expect(r.moved).toEqual([r.a[0] + 120, r.a[1] + 50]);
      expect(r.dSteps).toBe(1);
      expect(r.esc).toEqual(r.moved);
      expect(r.btn).toBe(true);
      expect(r.back).toEqual(r.a);
      expect(r.r43[2]).toBeCloseTo(720, 0);
    });

    it('ratios: 4:3, A4 landscape and portrait give their own page; custom cm sizes are kept within 5–200 cm', async () => {
      const r = await app.eval(() => {
        const out = {};
        for (const k of ['16:9c', '4:3', 'a4', 'a4p']) { window.afSlide.set({ ratio: k }); const f = window.afSlide.rect(); out[k] = { page: f.page, ratio: f.w / f.h }; }
        window.afSlide.set({ ratio: 'custom', w: 40, h: 10 }); out.custom = { page: window.afSlide.rect().page, saved: { ...model.afSlide }, inputs: !!document.getElementById('v2fSlideW') };
        window.afSlide.set({ ratio: 'custom', w: 999, h: 10 }); out.clamped = { ...model.afSlide };
        return out;
      });
      expect(r['16:9c'].page).toEqual([2560, 968]); // SF7: PowerPoint's Title and Content placeholder, 29.21 x 11.05 cm
      expect(r['16:9c'].ratio).toBeCloseTo(29.21 / 11.05, 2);
      expect(r['4:3'].page).toEqual([2560, 1920]);
      expect(r.a4.page).toEqual([2560, 1810]);
      expect(r.a4p.page).toEqual([1810, 2560]);
      expect(r.a4p.ratio).toBeCloseTo(21 / 29.7, 3);
      expect(r.custom).toMatchObject({ page: [2560, 640], saved: { on: true, ratio: 'custom', w: 40, h: 10 }, inputs: true });
      expect(r.clamped).toMatchObject({ on: true, ratio: 'custom', w: 33.87, h: 10 });
    });

    it('export dialog: the "Slide frame" page is chosen and its estimate uses the real slide size', async () => {
      const r = await app.eval(() => {
        window.afSlide.set({ ratio: '16:9' });
        document.getElementById('exportBtn').click(); const o = document.getElementById('v2fSlideOpt'), sel = document.getElementById('exportPage');
        const res = { value: sel.value, chosen: o.selected, text: o.textContent, info: document.querySelector('.af-slide-info')?.textContent || '', pt: window.afSlide.rect().pt };
        document.getElementById('exportDialog').close(); return res;
      });
      expect(r.value).toBe('2560x1440');
      expect(r.chosen).toBe(true);
      expect(r.text).toMatch(/2560 × 1440/);
      expect(r.info).toMatch(locale === 'en' ? /slide frame/i : /投影片框/);
    });

    it('SF3: the smallest text is measured over every exported text (values, wire names, LCD module), with its content', async () => {
      const r = await app.eval(() => {
        window.afSlide.set({ on: true, ratio: '16:9' }); const vr = document.getElementById('view').getBoundingClientRect();
        window.afLib.insert('blk_lcd', { x: vr.left + 900, y: vr.top + 200 }); render(); commit(); window.afSlide.draw();
        const f = window.afSlide.rect(), root = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml').documentElement;
        let min = Infinity; for (const t of root.querySelectorAll('text')) { if (!t.textContent.trim()) continue; let px = 0; for (let e = t; e?.getAttribute && !px; e = e.parentElement) px = parseFloat(e.getAttribute('font-size') || (/font-size:\s*([\d.]+)/.exec(e.getAttribute('style') || '') || [])[1]) || 0; if (px) min = Math.min(min, px); }
        const k = 33.867 * 72 / 2.54 * f.scale / 2560, tag = document.getElementById('v2fSlide').textContent;
        document.getElementById('exportBtn').click(); const info = document.querySelector('.af-slide-info')?.textContent || ''; document.getElementById('exportDialog').close();
        undo(); return { pt: f.pt, expect: min * k, text: f.ptText, tag, info, warn: document.getElementById('v2fSlide')?.classList.contains('warn') };
      });
      expect(r.pt).toBeCloseTo(r.expect, 1);
      expect(r.text).toBeTruthy();
      expect(r.tag).toContain(r.text);
      expect(r.tag).toMatch(locale === 'en' ? /block names/ : /方塊名稱/);
      expect(r.info).toContain(r.text);
    });

    it('SF12: at actual size 適合畫面 shows the frame alone; outside is faded by a mask that never takes a click', async () => {
      const r = await app.eval(async () => {
        window.afSlide.set({ on: true, ratio: '16:9' }); await new Promise(res => setTimeout(res, 50)); window.afSlide.draw(); fit();
        const f = window.afSlide.rect(), v = document.getElementById('view'), z = camera.z;
        const left = f.x * z + camera.x, right = (f.x + f.w) * z + camera.x, m = document.getElementById('v2fSlideMask');
        return { left, right, vw: v.clientWidth, mask: !!m, pe: m && getComputedStyle(m).pointerEvents, last: m && m === document.getElementById('world').lastElementChild, box: m && [parseFloat(m.style.left), parseFloat(m.style.width)], f: [f.x, f.w] };
      });
      expect(r.left).toBeGreaterThanOrEqual(0);
      expect(r.right).toBeLessThanOrEqual(r.vw);
      expect((r.vw - (r.right - r.left)) / 2).toBeLessThan(80); // the frame fills the view's width (not the whole drawing)
      expect(r.mask).toBe(true);
      expect(r.pe).toBe('none');
      expect(r.box[0]).toBe(r.f[0]); expect(r.box[1]).toBeCloseTo(r.f[1], 1);
      const off = await app.eval(async () => { window.afSlide.set({ fit: true }); await new Promise(res => setTimeout(res, 50)); window.afSlide.draw(); const m = !!document.getElementById('v2fSlideMask'); window.afSlide.set({ fit: false }); return m; });
      expect(off).toBe(false); // fit-content mode: no mask
    });

    it('save → load keeps the frame; undo turns it off again', async () => {
      const saved = await app.eval(() => projectData());
      await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
      await app.page.waitForTimeout(900);
      const r = await app.eval(() => ({ saved: model.afSlide, frame: !!document.getElementById('v2fSlide') }));
      expect(r).toMatchObject({ saved: { on: true, ratio: '16:9' }, frame: true });
      expect(Number.isFinite(r.saved.x)).toBe(true); // SF10: the position is saved
      const view = await app.eval(async () => { await new Promise(res => setTimeout(res, 300)); const f = window.afSlide.rect(), z = camera.z; return [f.x * z + camera.x >= 0, (f.x + f.w) * z + camera.x <= document.getElementById('view').clientWidth]; });
      expect(view).toEqual([true, true]); // SF12: reopened with the view on the frame
      const off = await app.eval(async () => { window.afSlide.set({ on: false }); await new Promise(res => setTimeout(res, 50)); const a = !!document.getElementById('v2fSlide'); undo(); await new Promise(res => setTimeout(res, 400)); return { a, b: model.afSlide?.on }; });
      expect(off).toEqual({ a: false, b: true });
    });

    it('a bad saved value is dropped', async () => {
      const r = await app.eval(() => validateDiagram({ ...JSON.parse(JSON.stringify(model)), afSlide: { on: true, ratio: 'poster' } }).afSlide);
      expect(r).toBeUndefined();
      expect(app.errors).toEqual([]);
    });
  });
}

// One page for the default-locale describes of this file (each sets up its own project): 2 app loads → 1 (VS2).
let shared = null;
const sharedApp = () => (shared ??= openApp());
afterAll(async () => { await (await shared)?.close(); });

describe('a frame placed by drawing is kept in the undo history (CR4)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); await app.createProject('function'); });

  it('an old file with the frame on and no position: placed once, in the newest undo state, and an undo keeps it', async () => {
    const r = await app.eval(async () => {
      select(null); model.afSlide = { on: true, ratio: '16:9' }; commit(); const steps = past.length; // as loaded from a file saved without x / y
      window.afSlide.draw(); const at = [model.afSlide.x, model.afSlide.y], top = JSON.parse(past.at(-1)).afSlide;
      model.nodes[0].title = 'Edited'; render(); commit(); window.afSlide.draw(); const edited = past.length - steps;
      undo(); await new Promise(res => setTimeout(res, 300)); window.afSlide.draw();
      return { placed: Number.isFinite(at[0]), edited, steps: past.length - steps, top: [top.x, top.y], at, after: [model.afSlide.x, model.afSlide.y] };
    });
    expect(r.placed).toBe(true);
    expect(r.top).toEqual(r.at);
    expect(r.after).toEqual(r.at);
    expect(r.edited).toBe(1); // placing the frame added no undo step of its own
    expect(r.steps).toBe(0);
    expect(app.errors).toEqual([]);
  });
});

describe('the frame is measured again only when the drawing changed (CR5)', () => {
  let app;
  beforeAll(async () => { app = await sharedApp(); await app.createProject('function'); });

  it('renders that change nothing do not export again; an edit or an undo does', async () => {
    const r = await app.eval(async () => {
      select(null); window.afSlide.set({ on: true }); await new Promise(res => setTimeout(res, 400));
      const real = exportSvgDocument; let n = 0; exportSvgDocument = (...a) => { n++; return real(...a); };
      try {
        const first = window.afSlide.draw(); render(); render(); await new Promise(res => setTimeout(res, 400)); window.afSlide.draw(); const idle = n;
        n = 0; model.nodes[0].title = 'A much longer block name'; render(); commit(); const edited = window.afSlide.draw(); const afterEdit = n;
        n = 0; undo(); await new Promise(res => setTimeout(res, 400)); const back = window.afSlide.draw(); const afterUndo = n;
        return { idle, afterEdit, afterUndo, same: JSON.stringify([first.x, first.y, first.w, first.pt]) === JSON.stringify([back.x, back.y, back.w, back.pt]), grew: edited.over <= first.over };
      } finally { exportSvgDocument = real; }
    });
    expect(r.idle).toBe(0);
    expect(r.afterEdit).toBeGreaterThan(0);
    expect(r.afterUndo).toBeGreaterThan(0);
    expect(r.same).toBe(true);
    expect(r.grew).toBe(true);
    expect(app.errors).toEqual([]);
  });
});
