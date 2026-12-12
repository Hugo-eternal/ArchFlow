// module: designs:function — v2-fix AX7 (user 2026-12-12; docs/ax7-pptx-evaluation.md): the export dialog's
// 「PowerPoint（可編輯）」 downloads a .pptx built in the page (window.afPptx.build). AX7a: a valid package — every
// part present, well-formed XML, a 16:9 slide — and the dialog wiring. AX7b: the drawing as editable shapes — one group per
// block (body, top bar, metrics band, pin names), wires as lines, names as text boxes, placed by the slide frame.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';
import { readZip } from '../../helpers/zip-read.js';

const build = (app) => app.eval(async () => { const b = await window.afPptx.build(); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return { b64: btoa(s), type: b.type }; });
const parts = async (app) => { const r = await build(app); return { type: r.type, files: readZip(Buffer.from(r.b64, 'base64')) }; };
// well-formed XML, checked by the browser's parser
const parseErrors = (app, files) => app.eval(list => list.filter(([, x]) => new DOMParser().parseFromString(x, 'application/xml').querySelector('parsererror')).map(([n]) => n), [...files].filter(([n]) => /\.(xml|rels)$/.test(n)).map(([n, b]) => [n, b.toString('utf8')]));

describe('PowerPoint export (AX7)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function');
    await app.eval(async () => { const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 500)); select(null); });
  });
  afterAll(async () => { await app?.close(); });

  it('AX7a: a complete package with well-formed parts and a 16:9 slide', async () => {
    const { type, files } = await parts(app);
    expect(type).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
    for (const n of ['[Content_Types].xml', '_rels/.rels', 'docProps/core.xml', 'docProps/app.xml', 'ppt/presentation.xml', 'ppt/_rels/presentation.xml.rels', 'ppt/slideMasters/slideMaster1.xml', 'ppt/slideMasters/_rels/slideMaster1.xml.rels', 'ppt/slideLayouts/slideLayout1.xml', 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', 'ppt/slides/slide1.xml', 'ppt/slides/_rels/slide1.xml.rels', 'ppt/theme/theme1.xml'])
      expect(files.has(n), n).toBe(true);
    expect(await parseErrors(app, files)).toEqual([]);
    expect(files.get('ppt/presentation.xml').toString()).toContain('<p:sldSz cx="12192000" cy="6858000"/>');
    // every relationship target exists
    for (const [n, b] of files) if (n.endsWith('.rels')) {
      const base = n.replace(/_rels\/[^/]*\.rels$/, ''), targets = [...b.toString().matchAll(/Target="([^"]+)"/g)].map(m => m[1]);
      for (const t of targets) { const full = new URL(t, 'http://x/' + base).pathname.slice(1); expect(files.has(full), n + ' → ' + t).toBe(true); }
    }
  });

  it('AX7a: the dialog offers PowerPoint and downloads a .pptx', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      let got = null; const keep = window.downloadBlob; window.downloadBlob = (blob, name) => { got = { name, type: blob.type, size: blob.size }; };
      try {
        document.getElementById('exportBtn').click(); await wait(100);
        const sel = document.getElementById('exportFormat'), opt = [...sel.options].find(o => o.value === 'pptx');
        sel.value = 'pptx'; sel.dispatchEvent(new Event('change')); await wait(50);
        const ui = { label: document.getElementById('doExport').textContent, scale: document.getElementById('scaleRow').hidden, transparent: document.getElementById('transparentExport').parentElement.hidden, page: document.getElementById('exportPage').parentElement.hidden };
        document.getElementById('doExport').click();
        for (let i = 0; i < 40 && !got; i++) await wait(50);
        const status = document.getElementById('exportStatus').textContent;
        sel.value = 'png'; sel.dispatchEvent(new Event('change')); document.getElementById('exportDialog').close();
        return { option: opt?.textContent, ui, got, status };
      } finally { window.downloadBlob = keep; }
    });
    expect(r.option).toBe('PowerPoint（可編輯）');
    expect(r.ui).toEqual({ label: '下載 PPTX', scale: true, transparent: true, page: true });
    expect(r.got?.name).toMatch(/\.pptx$/);
    expect(r.got?.type).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
    expect(r.status).toContain('PowerPoint');
    expect(app.errors).toEqual([]);
  });

  // AX7b: the slide, from the image export. Queried in the page with the browser's XML parser.
  const slide = async (app) => { const { files } = await parts(app); return { xml: files.get('ppt/slides/slide1.xml').toString(), pres: files.get('ppt/presentation.xml').toString() }; };
  const inspect = (app, xml) => app.eval((xml) => {
    const d = new DOMParser().parseFromString(xml, 'application/xml'), A = 'http://schemas.openxmlformats.org/drawingml/2006/main', Pn = 'http://schemas.openxmlformats.org/presentationml/2006/main';
    const tree = d.getElementsByTagNameNS(Pn, 'spTree')[0], top = [...tree.children].filter(e => ['sp', 'grpSp'].includes(e.localName));
    const name = e => e.getElementsByTagNameNS(Pn, 'cNvPr')[0]?.getAttribute('name') || '';
    const text = e => [...e.getElementsByTagNameNS(A, 'p')].map(p => [...p.getElementsByTagNameNS(A, 't')].map(t => t.textContent).join('')).filter(Boolean);
    const off = e => { const x = e.getElementsByTagNameNS(A, 'off')[0], ex = e.getElementsByTagNameNS(A, 'ext')[0]; return [+x.getAttribute('x'), +x.getAttribute('y'), +ex.getAttribute('cx'), +ex.getAttribute('cy')]; };
    const groups = top.filter(e => e.localName === 'grpSp').map(g => ({ name: name(g), parts: [...g.children].filter(e => e.localName === 'sp').map(s => ({ name: name(s), text: text(s) })), box: off(g) }));
    const free = top.filter(e => e.localName === 'sp' && e.getElementsByTagNameNS(A, 'custGeom').length).map(s => { const ln = s.getElementsByTagNameNS(A, 'ln')[0]; return { color: ln?.getElementsByTagNameNS(A, 'srgbClr')[0]?.getAttribute('val'), alpha: !!ln?.getElementsByTagNameNS(A, 'alpha').length, dash: ln?.getElementsByTagNameNS(A, 'prstDash')[0]?.getAttribute('val') || null }; });
    const boxes = top.filter(e => e.localName === 'sp' && e.getElementsByTagNameNS(Pn, 'cNvSpPr')[0]?.getAttribute('txBox') === '1').map(s => text(s).join(' '));
    const dots = top.filter(e => e.localName === 'sp' && e.getElementsByTagNameNS(A, 'prstGeom')[0]?.getAttribute('prst') === 'ellipse').length;
    const all = [...d.getElementsByTagNameNS(A, 'off')].map((o, i) => [+o.getAttribute('x'), +o.getAttribute('y')]);
    const sizes = [...d.getElementsByTagNameNS(A, 'rPr')].map(r => +r.getAttribute('sz'));
    return { groups, free, boxes, dots, minOff: [Math.min(...all.map(a => a[0])), Math.min(...all.map(a => a[1]))], sizes };
  }, xml);

  it('AX7b: car template — one group per block with its text inside, wires as lines in their colours, names and split dots', async () => {
    const { xml } = await slide(app);
    const r = await inspect(app, xml);
    const live = await app.eval(() => ({
      titles: model.nodes.map(n => n.partNumber || n.title),
      wires: [...document.querySelectorAll('#edges path.wire')].map(p => ({ hex: getComputedStyle(p).stroke, faded: +getComputedStyle(p).opacity < 1 })),
      names: [...document.querySelectorAll('#edges text.netlabel')].map(t => t.textContent),
      dots: document.querySelectorAll('#edges circle.v2f-split, #edges circle.junction').length,
    }));
    expect(r.groups.length).toBe(live.titles.length);
    for (const t of live.titles) expect(r.groups.some(g => g.parts[0].text[0] === t), t).toBe(true);
    // the body holds title and subtitle; the metrics band holds the figures (car: hidden pin names stay hidden)
    const battery = r.groups.find(g => g.parts[0].text[0] === '車用電池');
    expect(battery.parts[0].text).toEqual(['車用電池', '12 V 輸入']);
    expect(battery.parts.find(p => p.name === 'Metrics')?.text).toEqual(['12 V 3 A']);
    expect(r.groups.flatMap(g => g.parts).some(p => p.name.startsWith('Pin'))).toBe(false);
    expect(r.free.length).toBe(live.wires.length);
    expect(r.free.filter(f => f.alpha).length).toBe(live.wires.filter(w => w.faded).length);   // the view's faded wires
    expect(r.free.some(f => f.dash === 'dash')).toBe(true);
    for (const n of live.names) expect(r.boxes).toContain(n);
    expect(r.boxes).toContain('車用顯示器架構');
    expect(r.dots).toBe(live.dots);
    expect(r.minOff[0]).toBeGreaterThanOrEqual(0); expect(r.minOff[1]).toBeGreaterThanOrEqual(0);
  });

  it('AX7b: pin names go into their block\'s group (power-tree template, in its own page)', async () => {
    const own = await openApp(); await own.createProject('function');
    try {
      await own.eval(async () => { [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'))[0].click();
        createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 500)); select(null); });
      const r = await inspect(own, (await slide(own)).xml);
      const buck = r.groups.find(g => g.parts[0].text[0] === '降壓 5 V');
      expect(buck.parts.filter(p => p.name.startsWith('Pin')).map(p => p.text[0]).sort()).toEqual(['OUT', 'VIN']);
      expect(buck.parts.map(p => p.name)).toContain('Top bar');
      expect(own.errors).toEqual([]);
    } finally { await own.close(); }
  });
  it('AX7b: with the slide frame on, the slide is the frame (1 px = 1 pt) and blocks keep their place in it', async () => {
    const live = await app.eval(async () => { window.afSlide.set({ on: true, ratio: '4:3' }); await new Promise(r => setTimeout(r, 100)); const f = window.afSlide.draw(), n = model.nodes[0];
      return { fx: f.x, fy: f.y, nx: n.x, ny: n.y, title: n.partNumber || n.title, tsz: parseFloat(getComputedStyle(document.getElementById(n.id).querySelector('.title')).fontSize) }; });
    const { xml, pres } = await slide(app);
    await app.eval(() => window.afSlide.set({ on: false }));
    expect(pres).toContain('<p:sldSz cx="9144000" cy="6858000"/>');   // 25.4 × 19.05 cm
    const r = await inspect(app, xml), g = r.groups.find(g => g.parts[0].text[0] === live.title);
    // the group starts at the block (or a pin name left of it); the body shape at the block's corner
    const body = await app.eval((xml) => { const d = new DOMParser().parseFromString(xml, 'application/xml'), A = 'http://schemas.openxmlformats.org/drawingml/2006/main'; const g = d.getElementsByTagNameNS('http://schemas.openxmlformats.org/presentationml/2006/main', 'grpSp')[0]; const sp = [...g.children].find(e => e.localName === 'sp'); const o = sp.getElementsByTagNameNS(A, 'off')[0]; return [+o.getAttribute('x'), +o.getAttribute('y')]; }, xml);
    expect(Math.abs(body[0] - (live.nx - live.fx) * 12700)).toBeLessThan(12700 * 2.5);
    expect(Math.abs(body[1] - (live.ny - live.fy) * 12700)).toBeLessThan(12700 * 2.5);
    expect(r.sizes).toContain(Math.round(live.tsz * 100));   // the title at its real size
    expect(g).toBeTruthy();
    expect(app.errors).toEqual([]);
  });
});
