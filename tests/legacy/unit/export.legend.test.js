// module: export — v2-fix AD8: the export dialog offers 「加入線路圖例」. When it is on and the diagram uses two
// or more wire kinds, the exported image is 32 units taller at the top and carries the canvas legend there.
// Off by default; the choice is remembered; hidden for JSON and for diagrams with one wire kind.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const exported = () => {
  const r = exportSvgDocument(false), doc = new DOMParser().parseFromString(r.source, 'image/svg+xml'), root = doc.documentElement;
  const g = root.querySelector('.v2f-export-legend');
  return { vb: root.getAttribute('viewBox').split(' ').map(Number), height: r.height, legend: g ? [...g.querySelectorAll('text')].map(t => t.textContent) : null,
    strokes: g ? [...g.querySelectorAll('path')].map(p => p.getAttribute('stroke')) : null, bg: root.querySelector(':scope > rect[fill="#ffffff"]')?.getAttribute('height') };
};

describe('wire legend in exported images (AD8)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function'); });
  afterAll(async () => { await app?.close(); });

  it('off by default: the dialog shows the option unchecked and the image has no legend', async () => {
    const r = await app.eval(src => {
      localStorage.removeItem('archflow-export-legend');
      document.getElementById('exportBtn').click();
      const row = document.getElementById('v2fLegendRow');
      return { kinds: window.afExportLegend.kinds(), hidden: row?.hidden, checked: row?.querySelector('input').checked, text: row?.textContent, out: (0, eval)('(' + src + ')')() };
    }, exported.toString());
    expect(r.kinds.length).toBeGreaterThan(1);
    expect(r).toMatchObject({ hidden: false, checked: false, text: '加入線路圖例' });
    expect(r.out.legend).toBeNull();
  });

  it('turned on: the image is 32 taller and lists the kinds in use with their colours; the choice is remembered', async () => {
    const r = await app.eval(src => {
      const before = (0, eval)('(' + src + ')')();
      const box = document.querySelector('#legendExport');
      box.click();
      const after = (0, eval)('(' + src + ')')();
      document.getElementById('exportDialog').close();
      document.getElementById('exportBtn').click();
      return { before, after, stored: localStorage.getItem('archflow-export-legend'), checkedAgain: document.querySelector('#legendExport').checked, kinds: window.afExportLegend.kinds(), colors: Object.fromEntries(['power', 'signal', 'bus'].map(k => [k, styles[k].color])) };
    }, exported.toString());
    expect(r.after.vb[1]).toBe(r.before.vb[1] - 32);
    expect(r.after.vb[3]).toBe(r.before.vb[3] + 32);
    expect(r.after.height).toBe(r.before.height + 32);
    expect(Number(r.after.bg)).toBe(r.before.vb[3] + 32);
    const names = { power: '電源', signal: '訊號', bus: '匯流排' };
    expect(r.after.legend).toEqual(r.kinds.map(k => names[k]));
    expect(r.after.strokes).toEqual(r.kinds.map(k => r.colors[k]));
    expect(r.stored).toBe('1');
    expect(r.checkedAgain).toBe(true);
  });

  it('hidden for JSON; with one wire kind there is no option and no legend', async () => {
    const r = await app.eval(src => {
      const fmt = document.getElementById('exportFormat');
      fmt.value = 'json'; fmt.dispatchEvent(new Event('change'));
      const json = document.getElementById('v2fLegendRow').hidden;
      fmt.value = 'png'; fmt.dispatchEvent(new Event('change'));
      document.getElementById('exportDialog').close();
      for (const e of model.edges) e.kind = 'signal';
      render();
      document.getElementById('exportBtn').click();
      const one = document.getElementById('v2fLegendRow').hidden;
      const out = (0, eval)('(' + src + ')')();
      document.getElementById('exportDialog').close();
      localStorage.removeItem('archflow-export-legend');
      return { json, one, legend: out.legend };
    }, exported.toString());
    expect(r).toEqual({ json: true, one: true, legend: null });
  });
});
