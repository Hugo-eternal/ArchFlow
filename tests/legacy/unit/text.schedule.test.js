// module: designs:schedule — v2-fix X2 → X3 (user request): text boxes use the same settings panel in every
// design — the architecture panel (文字樣式: size, colour, bold/italic, alignment, fill, width) under the content
// card, with no 屬性／外觀 tabs. The schedule's own 外觀 card is gone. Settings show while selected and after.
// A text box with no font chosen keeps the diagram font; a font saved by an older version still shows.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const panelOf = async (app) => app.eval(async () => {
  model.texts = model.texts || []; model.texts.push({ id: 'p1', text: 'T', x: 200, y: 300, w: 220, size: 14, color: '#243e5d', align: 'left', background: 'transparent' });
  render(); commit(); select({ type: 'text', id: 'p1' }); await new Promise(r => setTimeout(r, 400));
  const ins = document.getElementById('inspector'), tabs = document.querySelector('.inspector-tabs');
  return { rows: [...ins.querySelectorAll('.af15-text .af15-row-label')].map(l => l.textContent), tabs: !!tabs?.offsetParent, card: !!document.querySelector('.text-ux-appearance') };
});

describe('text box panel is the same in every design (X3)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('architecture and schedule show the same 文字樣式 rows, no tabs, no 外觀 card', async () => {
    await app.createProject('function', { examples: false }); const fn = await panelOf(app);
    await app.createProject('schedule', { examples: false }); const sc = await panelOf(app);
    expect(fn.rows.length).toBeGreaterThan(5);
    expect(sc).toEqual(fn);
    expect(sc).toMatchObject({ tabs: false, card: false });
  });

  it('in a schedule the panel changes size, colour, fill, width, alignment and bold, selected or not; tabs come back after', async () => {
    await app.createProject('schedule', { examples: true });
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      model.texts = model.texts || []; model.texts.push({ id: 'sx1', text: '時程文字', x: 200, y: 400, w: 220, size: 14, color: '#243e5d', bold: false, italic: false, align: 'left', background: 'transparent' });
      render(); commit(); select({ type: 'text', id: 'sx1' }); await wait(400);
      const sec = () => document.querySelector('#inspector .af15-text'), btn = t => [...sec().querySelectorAll('button')].find(b => b.textContent.trim() === t);
      btn('標題').click(); await wait(80); btn('靠右').click(); await wait(80); btn('淡黃').click(); await wait(80); btn('粗體').click(); await wait(80);
      sec().querySelectorAll('.af15-sw:not(.af15-sw-custom)')[5].click(); await wait(80);
      const w = sec().querySelector('input[aria-label="寬度"]'); w.value = '300'; w.dispatchEvent(new Event('input')); w.dispatchEvent(new Event('change')); await wait(150);
      const el = () => document.querySelector('.free-text[data-text-id="sx1"]'), look = () => { const c = getComputedStyle(el().querySelector('.free-text-content')); return [c.fontSize, c.color, getComputedStyle(el()).backgroundColor, el().style.width, c.textAlign, c.fontWeight]; };
      const selected = look(); select(null); render(); await wait(200); const plain = look();
      const tabsBack = !!document.querySelector('.inspector-tabs')?.offsetParent;
      // older files: a saved font still shows; no font → no font variable (diagram font)
      model.texts.push({ id: 'sx2', text: '舊字型', x: 200, y: 480, w: 220, size: 14, font: 'Georgia' }, { id: 'sx3', text: '預設', x: 200, y: 540, w: 220, size: 14 }); render(); await wait(200);
      const f2 = getComputedStyle(document.querySelector('.free-text[data-text-id="sx2"] .free-text-content')).fontFamily.split(',')[0].replace(/"/g, '');
      return { selected, plain, tabsBack, f2, f3: document.querySelector('.free-text[data-text-id="sx3"]').style.getPropertyValue('--text-box-font'), saved: model.texts.find(t => t.id === 'sx1') };
    });
    const want = ['42.6667px', r.selected[1], 'rgb(255, 247, 214)', '300px', 'right', '700'];
    expect(r.selected).toEqual(want);
    expect(r.plain).toEqual(want);
    expect(r.selected[1]).not.toBe('rgb(36, 62, 93)');
    expect(r.saved).toMatchObject({ size: 32, align: 'right', background: '#fff7d6', bold: true, w: 300 });
    expect(r.tabsBack).toBe(true);
    expect(r.f2).toBe('Georgia');
    expect(r.f3).toBe('');
  });
});
