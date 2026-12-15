// module: designs:function — v2-fix LM6 (user picked option A): a GOA band with its label in the glass border on the
// edges perpendicular to the IC edge — none (default), one side or both; drawing only, no pins.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('LCD module GOA band (LM6)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); await app.eval(async () => { const v = document.getElementById('view').getBoundingClientRect(); window.afLib.insert('blk_lcd', { x: v.left + v.width / 2, y: v.top + v.height / 2 }); await new Promise(r => setTimeout(r, 50)); }); });
  afterAll(async () => { await app?.close(); });
  const look = () => app.eval(() => { const n = model.nodes.find(x => x.afSym === 'lcd'), g = document.getElementById(n.id).querySelector('.af24-glyph'), z = window.afLcd.geom(n);
    return { goa: n.afLcd.goa, bands: [...g.querySelectorAll('.lcd-goa')].map(r => { const y = +r.getAttribute('y'), x = +r.getAttribute('x'), h = +r.getAttribute('height'), w = +r.getAttribute('width'); return y + h <= z.aa.y + 0.5 ? 't' : y >= z.aa.y + z.aa.h - 0.5 ? 'b' : x + w <= z.aa.x + 0.5 ? 'l' : 'r'; }), labels: g.querySelectorAll('.lcd-goa-label').length, ports: n.ports.length }; });
  const pick = t => app.eval(async t => { const wait = ms => new Promise(r => setTimeout(r, ms)); select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); await wait(250); [...document.querySelector('#inspector .af24-seg[aria-label="GOA"]').querySelectorAll('button')].find(b => b.textContent === t).click(); await wait(150); }, t);

  it('none by default; one side and both sides on the edges perpendicular to the IC edge; no pins added', async () => {
    const p0 = (await look()).ports; expect(await look()).toMatchObject({ goa: 'none', bands: [], labels: 0 });
    await pick('單側'); expect(await look()).toMatchObject({ goa: 'one', bands: ['t'], labels: 1, ports: p0 });
    await pick('雙側'); expect(await look()).toMatchObject({ goa: 'both', bands: ['t', 'b'], labels: 2, ports: p0 });
  });

  it('follows R (IC edge on top → GOA left and right) and is saved', async () => {
    await app.eval(() => { select({ type: 'node', id: model.nodes.find(x => x.afSym === 'lcd').id }); window.afLib.rotate(); });
    expect((await look()).bands.sort()).toEqual(['l', 'r']);
    const saved = await app.eval(() => projectData()); app.page.on('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) }); await app.page.waitForTimeout(800);
    expect((await look()).goa).toBe('both');
    expect(await app.eval(() => exportSvgDocument(false).source.includes('lcd-goa'))).toBe(true);
  });
});
