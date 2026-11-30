// module: designs:schedule — v2-fix X2 (user report): in a schedule, the text box appearance card (外觀 tab)
// saved its settings but the font never changed and the alignment did not show while the box was selected (a
// schedule rule read another variable); the background only showed while editing (fixed by X1). A text box
// with no font chosen keeps the diagram font in every design.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('schedule text box appearance (X2)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule', { examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('the 外觀 card changes font, size, colour, background, width, alignment and bold, selected or not', async () => {
    const r = await app.eval(async () => {
      model.texts = model.texts || []; model.texts.push({ id: 'sx1', text: '時程文字', x: 200, y: 400, w: 220, size: 14, color: '#243e5d', bold: false, italic: false, align: 'left', background: 'transparent' });
      render(); commit(); select({ type: 'text', id: 'sx1' }); await new Promise(r => setTimeout(r, 400));
      [...document.querySelectorAll('.inspector-tabs button')].find(b => b.textContent.trim() === '外觀').click(); await new Promise(r => setTimeout(r, 300));
      const card = document.querySelector('#scheduleAppearanceRegion .text-ux-appearance'), visible = !!card?.offsetParent;
      const fontOptions = [...card.querySelector('[data-k="font"]').options].map(o => o.value);
      const set = (k, v) => { const i = card.querySelector(`[data-k="${k}"]`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); };
      set('font', 'Georgia'); set('size', 20); set('color', '#c23a3a'); set('background', '#fff7d6'); set('w', 300);
      card.querySelector('[data-a="right"]').click();
      const b = card.querySelector('[data-c="bold"]'); b.checked = true; b.dispatchEvent(new Event('input', { bubbles: true })); b.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => setTimeout(r, 150));
      const el = () => document.querySelector('.free-text[data-text-id="sx1"]'), look = () => { const c = getComputedStyle(el().querySelector('.free-text-content')); return [c.fontFamily.split(',')[0].replace(/"/g, ''), c.fontSize, c.color, getComputedStyle(el()).backgroundColor, el().style.width, c.textAlign, c.fontWeight]; };
      const selected = look(); select(null); render(); await new Promise(r => setTimeout(r, 150)); const plain = look();
      // no font chosen → the diagram font, not Segoe UI
      model.texts.push({ id: 'sx2', text: '預設字型', x: 200, y: 480, w: 220, size: 14, color: '#243e5d', bold: false, italic: false }); render(); commit(); await new Promise(r => setTimeout(r, 200));
      const e2 = document.querySelector('.free-text[data-text-id="sx2"]');
      return { visible, fontOptions, selected, plain, defaultFont: getComputedStyle(e2).fontFamily === getComputedStyle(e2).getPropertyValue('--diagram-font').trim() || !/Segoe UI/.test(getComputedStyle(e2).fontFamily.split(',')[0]), hasVar: e2.style.getPropertyValue('--text-box-font') };
    });
    expect(r.visible).toBe(true);
    expect(r.fontOptions[0]).toBe('');
    const want = ['Georgia', '26.6667px', 'rgb(194, 58, 58)', 'rgb(255, 247, 214)', '300px', 'right', '700'];
    expect(r.selected).toEqual(want);
    expect(r.plain).toEqual(want);
    expect(r.defaultFont).toBe(true);
    expect(r.hasVar).toBe('');
  });
});
