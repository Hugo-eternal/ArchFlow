// module: designs:function — v2-fix X1 (user report): the text box panel's 對齊 (left/centre/right) and 底色
// (transparent/white/light yellow/light blue) changed the saved values but nothing on the canvas or in the export
// outside schedules (only the schedule stylesheet read --text-box-align / --text-box-bg).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('text box alignment and background (X1)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('the panel buttons change the canvas: alignment and background, selected or not; the export draws the background', async () => {
    const r = await app.eval(async () => {
      newFreeText({ x: 200, y: 200 }); await new Promise(r => setTimeout(r, 150));
      const t = model.texts.at(-1); t.text = '對齊測試 abc'; t.w = 300; render(); select({ type: 'text', id: t.id }); await new Promise(r => setTimeout(r, 400));
      const btn = label => { const b = [...document.querySelectorAll('#inspector button')].find(b => b.textContent.trim() === label); if (!b) throw Error('no button ' + label + ' in: ' + document.getElementById('inspector').innerText.slice(0, 200)); return b; };
      const el = () => document.querySelector(`.free-text[data-text-id="${t.id}"]`), look = () => ({ align: getComputedStyle(el().querySelector('.free-text-content')).textAlign, bg: getComputedStyle(el()).backgroundColor });
      const before = look();
      btn('靠右').click(); await new Promise(r => setTimeout(r, 150)); btn('淡黃').click(); await new Promise(r => setTimeout(r, 150));
      const selected = look(), saved = { ...model.texts.find(x => x.id === t.id) };
      select(null); render(); await new Promise(r => setTimeout(r, 150)); const plain = look();
      const d = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml'), rect = [...d.querySelectorAll('rect')].find(x => x.getAttribute('fill') === '#fff7d6');
      select({ type: 'text', id: t.id }); await new Promise(r => setTimeout(r, 400)); btn('置中').click(); await new Promise(r => setTimeout(r, 150)); btn('透明').click(); await new Promise(r => setTimeout(r, 150)); select(null); render(); await new Promise(r => setTimeout(r, 150));
      return { before, selected, plain, saved: [saved.align, saved.background], exportBg: !!rect, back: look() };
    });
    expect(r.before.align).toMatch(/left|start/);
    expect(r.saved).toEqual(['right', '#fff7d6']);
    expect(r.selected).toEqual({ align: 'right', bg: 'rgb(255, 247, 214)' });
    expect(r.plain).toEqual({ align: 'right', bg: 'rgb(255, 247, 214)' });
    expect(r.exportBg).toBe(true);
    expect(r.back).toEqual({ align: 'center', bg: 'rgba(0, 0, 0, 0)' });
  });
});
