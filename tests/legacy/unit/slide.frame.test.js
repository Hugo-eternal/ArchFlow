// module: export — v2-fix SF1: the slide frame. A dashed rectangle on the canvas shows one slide (16:9, 4:3, A4
// landscape/portrait or a custom size in cm), fitted to the content exactly like the export dialog places the
// diagram on a page; the export dialog offers a "Slide frame" page; the label gives the smallest text in pt on the
// real slide. Saved with the design; one undo step; off by default.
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
      expect(r.saved).toEqual({ on: true, ratio: '16:9' });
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
      expect(r).toEqual({ inside: true, saved: { on: true, ratio: '16:9', fit: true }, after: { on: true, ratio: '16:9' }, w: 960 });
    });

    it('SF4: content that fits is exported 1:1 (20 px block name = 20 pt); content wider than the frame is shrunk and the frame warns', async () => {
      const r = await app.eval(async () => {
        const keep = JSON.stringify(model), id = model.nodes[0].id; model.nodes = model.nodes.filter(n => n.id === id); model.edges = []; model.texts = []; model.junctions = []; render(); commit();
        const a = window.afSlide.draw(); document.getElementById('exportBtn').click(); const page = pageExportDocument(false); document.getElementById('exportDialog').close();
        const one = { scale: a.scale, over: a.over, page: page.diagramScale, title: a.titlePt, warn: document.getElementById('v2fSlide').classList.contains('warn') };
        const n2 = clone(model.nodes[0]); n2.id = 'far'; n2.x = model.nodes[0].x + 1600; model.nodes.push(n2); render(); commit();
        const b = window.afSlide.draw(), el = document.getElementById('v2fSlide');
        const two = { over: b.over, w: b.w, warn: el.classList.contains('warn'), tag: el.textContent };
        model = JSON.parse(keep); render(); commit(); return { one, two };
      });
      expect(r.one.scale).toBeCloseTo(2560 / 960, 3);
      expect(r.one.page).toBeCloseTo(2560 / 960, 3);
      expect(r.one.over).toBe(1);
      expect(r.one.title).toBeCloseTo(20, 0);
      expect(r.two.over).toBeLessThan(.75);
      expect(r.two.w).toBeCloseTo(960, 0);
      expect(r.two.warn).toBe(true);
      expect(r.two.tag).toMatch(locale === 'en' ? /overflows: exported at \d+%/ : /內容超出框，匯出縮為 \d+%/);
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
      expect(r.custom).toEqual({ page: [2560, 640], saved: { on: true, ratio: 'custom', w: 40, h: 10 }, inputs: true });
      expect(r.clamped).toEqual({ on: true, ratio: 'custom', w: 33.87, h: 10 });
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

    it('save → load keeps the frame; undo turns it off again', async () => {
      const saved = await app.eval(() => projectData());
      await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
      await app.page.waitForTimeout(900);
      const r = await app.eval(() => ({ saved: model.afSlide, frame: !!document.getElementById('v2fSlide') }));
      expect(r).toEqual({ saved: { on: true, ratio: '16:9' }, frame: true });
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
