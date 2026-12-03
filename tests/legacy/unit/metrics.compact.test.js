// module: designs:power — v2-fix BD2 (user 2026-12-03, block design): the value band shows numbers and units only
// ("3.3 V  0.3 A"), units as large as the numbers, so the smallest text is no longer the 11 px 電壓／電流 words. The words
// stay in a tooltip and come back with 版面與字體 → 數值前顯示「電壓／電流／效率」字樣. New designs are compact; files saved
// without the setting keep the words.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const look = app => app.eval(() => {
  const item = document.querySelector('#world .metric-item'), key = item?.querySelector('.metric-key'), unit = item?.querySelector('.metric-unit'), val = item?.children[1];
  return { mode: model.afMetrics ?? null, key: key && getComputedStyle(key).display, unitPx: unit && parseFloat(getComputedStyle(unit).fontSize), valPx: val && parseFloat(getComputedStyle(val).fontSize), title: item?.title || '', svgKey: />(電壓|Voltage)</.test(exportSvgDocument(false).source) };
});

describe('compact values (BD2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('power', { examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('a new design: no 電壓／電流 words on the canvas or in the export; units as large as the numbers; the words in a tooltip', async () => {
    const r = await look(app);
    expect(r.mode).toBe('compact');
    expect(r.key).toBe('none');
    expect(r.unitPx).toBe(r.valPx);
    expect(r.title).toMatch(/電壓|電流|功率|效率/);
    expect(r.svgKey).toBe(false);
  });

  it('the smallest text on the slide is no longer the 11 px words', async () => {
    const r = await app.eval(async () => { window.afSlide.set({ on: true }); await new Promise(res => setTimeout(res, 100)); const f = window.afSlide.draw(); window.afSlide.set({ on: false }); return [f.pt, f.ptText]; });
    expect(r[0]).toBeGreaterThanOrEqual(12.9);
    expect(r[1]).not.toMatch(/電壓|電流|效率/);
  });

  it('版面與字體 brings the words back (one undo step) and they are saved', async () => {
    const r = await app.eval(async () => { document.getElementById('designBtn').click(); await new Promise(res => setTimeout(res, 100)); const cb = document.getElementById('metricKeys'), was = cb.checked, steps = past.length; cb.click(); await new Promise(res => setTimeout(res, 100)); document.getElementById('designDialog').close(); return { was, steps: past.length - steps }; });
    expect(r).toEqual({ was: false, steps: 1 });
    const a = await look(app);
    expect(a.mode).toBe(null);
    expect(a.key).not.toBe('none');
    expect(a.svgKey).toBe(true);
  });

  it('a file saved without the setting keeps the words', async () => {
    const saved = await app.eval(() => { delete model.afMetrics; render(); commit(); return projectData(); });
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await app.page.waitForTimeout(900);
    const r = await look(app);
    expect(r.mode).toBe(null);
    expect(r.key).not.toBe('none');
    expect(app.errors).toEqual([]);
  });
});
