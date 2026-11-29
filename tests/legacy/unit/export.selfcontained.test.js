// module: export — v2-fix B17: the exported SVG carries its own colours, so it looks the same
// outside ArchFlow (no stylesheet, no CSS variables, every currentColor has a colour to resolve to).
// V2.10.1: symbol and connector glyphs used fill="currentColor" with no color attribute, so other
// viewers painted their shaded parts black instead of the on-screen line colour.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

const audit = () => {
  const { source } = exportSvgDocument(false);
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const unresolved = [];
  for (const el of doc.querySelectorAll('*')) {
    const uses = ['fill', 'stroke'].some(a => el.getAttribute(a) === 'currentColor') || /currentColor/.test(el.getAttribute('style') || '');
    if (!uses) continue;
    let p = el, ok = false;
    for (; p && p.nodeType === 1; p = p.parentNode) if (p.hasAttribute('color') || /(^|;)\s*color\s*:/.test(p.getAttribute('style') || '')) { ok = true; break; }
    if (!ok) unresolved.push(el.outerHTML.slice(0, 120));
  }
  return { unresolved, vars: /var\(--/.test(source), style: !!doc.querySelector('style') };
};

describe('exported SVG is self-contained (B17)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('function design with symbols, a connector, blocks and a frame', async () => {
    await app.createProject('function');
    const r = await app.eval(async src => {
      model = { nodes: [], edges: [], junctions: [], texts: [] }; render(); commit();
      // E6: no LCD module any more: two blocks inside a frame, then the parts
      for (let i = 0; i < 2; i++) { select(null); document.getElementById('add').click(); await new Promise(r => setTimeout(r, 150)); document.activeElement?.blur?.(); Object.assign(model.nodes.at(-1), { x: 300 * i, y: 120 }); }
      model.afFrames = [{ id: 'frame1', title: 'Panel', x: -40, y: 60, w: 620, h: 300, style: 'dash', color: 'teal' }]; render(); commit();
      for (const [k, x] of [['res', 1100], ['gnd', 1300], ['dio', 1500], ['led', 1700], ['conn_fpc', 1900], ['bat', 2100], ['nmos', 2300]]) afLib.insert(k, { x, y: 120 });
      await new Promise(r => setTimeout(r, 300));
      return (0, eval)('(' + src + ')')();
    }, audit.toString());
    expect(r.unresolved).toEqual([]);
    expect(r.vars).toBe(false);
    expect(r.style).toBe(false);
  });

  it('power design', async () => {
    await app.createProject('power');
    const r = await app.eval(src => (0, eval)('(' + src + ')')(), audit.toString());
    expect(r).toEqual({ unresolved: [], vars: false, style: false });
  });
});
