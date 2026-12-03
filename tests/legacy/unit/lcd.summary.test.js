// module: designs:function — v2-fix LM5 (docs/lcd-module.md §4): the backlight summary in the module's header (default on)
// and the legend card beside the glass (default off; strings drawn as a pattern, never one LED or zone at a time).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const setup = (app, bl) => app.eval(async bl => {
  const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); await new Promise(r => setTimeout(r, 50));
  const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd.bl = { ...n.afLcd.bl, ...bl }; window.afLcd.layout(n); render(); commit(); select({ type: 'node', id: n.id });
}, bl);
const look = app => app.eval(() => {
  const n = model.nodes.find(x => x.afSym === 'lcd'), g = document.getElementById(n.id).querySelector('.af24-glyph'), q = c => [...g.querySelectorAll(c)].map(t => t.textContent), z = window.afLcd.geom(n);
  const cards = [...g.querySelectorAll('.lcd-card')].map(r => ({ x: +r.getAttribute('x'), y: +r.getAttribute('y'), w: +r.getAttribute('width'), h: +r.getAttribute('height') }));
  return { sum: q('.lcd-blu-sum'), cards, titles: q('.lcd-card-title'), lines: q('.lcd-card-line'), texts: q('text'), links: g.querySelectorAll('.lcd-card-link').length, panel: z.panel, w: n.w, h: n.h };
});
const toggle = (app, cls) => app.eval(async cls => { const wait = ms => new Promise(r => setTimeout(r, ms)); select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); await wait(250); document.querySelector(`#inspector .af50-${cls} input`).click(); await wait(150); }, cls);

describe('LCD module backlight summary and card (LM5)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); await setup(app, { type: 'direct' }); });
  afterAll(async () => { await app?.close(); });

  it('LM12a: the module shows only the ticked items — direct-lit: LED DRV label and type by default; edge-lit: type only', async () => {
    const pill = () => app.eval(() => document.querySelectorAll('#' + model.nodes.find(x => x.afSym === 'lcd').id + ' .lcd-led-drv').length);
    expect((await look(app)).sum).toEqual(['直下式・48 區']); expect(await pill()).toBe(1);
    for (const k of ['driver', 'leds', 'elec']) await toggle(app, 'show-' + k);
    expect((await look(app)).sum).toEqual(['直下式・48 區', 'LED Driver ×2（模組內）· 16ch', '1S48P・48 顆', '3.0 V・2880 mA・8.6 W']);
    await toggle(app, 'show-drv'); await toggle(app, 'show-kind'); expect(await pill()).toBe(0); expect((await look(app)).sum.length).toBe(3);
    await toggle(app, 'show-drv'); await toggle(app, 'show-kind');
    expect(await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); return window.afLcd.bluShown({ afLcd: { bl: { ...n.afLcd.bl, type: 'edge', show: null } } }); })).toEqual(['側入式']); // no light-bar notes (user 2026-12-02)
  });

  it('the card: beside the glass away from the IC edge, joined by a dashed line, with the pattern and the numbers', async () => {
    const before = await look(app); expect(before.cards).toEqual([]);
    await toggle(app, 'card');
    const s = await look(app);
    expect(s.cards.length).toBe(1); expect(s.links).toBe(1);
    expect(s.cards[0].x).toBeGreaterThan(s.panel.x + s.panel.w); // IC edge left → card on the right
    expect(s.w).toBeGreaterThan(before.w);
    expect(s.titles).toEqual(['BLU・背光說明']);
    expect(s.texts).toEqual(expect.arrayContaining(['1 串', '48 並', '48 區']));
    expect(s.lines).toEqual(s.sum); // the card lists the same ticked items
    expect(await app.eval(() => exportSvgDocument(false).source.includes('lcd-card'))).toBe(true);
  });

  it('edge-lit: no light-bar notes; two backlights: two cards that do not overlap', async () => {
    await app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'); n.afLcd.bl = { ...n.afLcd.bl, type: 'edge' }; n.afLcd.blN = 2; n.afLcd.bl2 = { ...n.afLcd.bl, type: 'direct', alt: true, card: true }; window.afLcd.layout(n); render(); });
    const s = await look(app);
    expect(s.sum.slice(0, 1)).toEqual(['側入式']); // the ticks set above stay; no light-bar notes
    expect(s.texts).toEqual(expect.arrayContaining(['6 串', '4 並'])); expect(s.texts.some(t => /燈條/.test(t))).toBe(false);
    expect(s.cards.length).toBe(2);
    const [a, b] = s.cards; expect(b.y >= a.y + a.h || a.y >= b.y + b.h).toBe(true);
  });

  it('English', async () => {
    const en = await openApp({ locale: 'en' });
    try { await en.createProject('function', { examples: false }); await setup(en, { type: 'direct', card: true });
      const s = await look(en); expect(s.sum[0]).toBe('Direct-lit · 48 zones'); expect(s.titles).toEqual(['BLU · backlight']); }
    finally { await en.close(); }
  });
});
