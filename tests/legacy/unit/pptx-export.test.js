// module: designs:function — v2-fix AX7 (user 2026-12-12; docs/ax7-pptx-evaluation.md): the export dialog's
// 「PowerPoint（可編輯）」 downloads a .pptx built in the page (window.afPptx.build). AX7a: a valid package — every
// part present, well-formed XML, a 16:9 slide — and the dialog wiring. AX7b: the drawing as editable shapes — one group per
// block (body, top bar, metrics band, pin names), wires as lines, names as text boxes, placed by the slide frame. AX7c:
// area frames, line-count marks, hops, the wire legend, library symbols and LCD modules as pictures. AX7d: fonts,
// languages, the file name, architecture designs only.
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

  // AQ23: with the wire legend on, the car template (wide enough to fill the slide's width) put the legend 5.6 pt above
  // the top of the slide: the legend sits inside the 48 units trimmed off the drawing's sides.
  it('AQ23: the wire legend stays on the slide', async () => {
    await app.eval(() => localStorage.setItem('archflow-export-legend', '1'));
    try {
      const xml = (await parts(app)).files.get('ppt/slides/slide1.xml').toString();
      const seg = xml.slice(xml.indexOf('name="Legend"')), off = /<a:off x="(-?\d+)" y="(-?\d+)"\/>/.exec(seg);
      expect(off).not.toBeNull();
      expect(+off[2]).toBeGreaterThanOrEqual(0);
      const tops = [...xml.matchAll(/<a:off x="-?\d+" y="(-?\d+)"\/>/g)].map(m => +m[1]);
      expect(Math.min(...tops)).toBeGreaterThanOrEqual(0);
    } finally { await app.eval(() => localStorage.removeItem('archflow-export-legend')); }
  });

  // AQ24: a block with vertical text (文字方向「直」) came out with its name as horizontal lines.
  it('AQ24: a vertical-text block keeps vertical text in the .pptx', async () => {
    // (turning a block's text vertical also turns the block; where that would not fit the grid the engine keeps it as it was)
    const id = await app.eval(() => { for (const n of model.nodes.filter(n => !n.afSym && !n.afShape && !n.afConn && n.partNumber)) { window.afTextDir.set(n.id, 'v'); if (model.nodes.find(x => x.id === n.id)?.afTextDir === 'v') { select(null); render(); return n.id; } } return null; });
    expect(id).not.toBeNull();
    try {
      const name = await app.eval(id => model.nodes.find(n => n.id === id).partNumber, id);
      const xml = (await parts(app)).files.get('ppt/slides/slide1.xml').toString();
      const i = xml.indexOf('name="Block ' + name), grp = xml.slice(i, xml.indexOf('</p:grpSp>', i));
      expect(i).toBeGreaterThan(-1);
      const body = /<a:bodyPr([^>]*)>(?:(?!<\/p:txBody>).)*<a:t>([^<]*)<\/a:t>/s.exec(grp.slice(grp.indexOf('name="' + name)));
      expect(body?.[1]).toContain('vert="vert"');
      expect(grp).toContain('<a:t>' + name + '</a:t>');
      // other blocks stay horizontal
      expect((xml.match(/vert="vert"/g) || []).length).toBe(1);
    } finally { await app.eval(id => window.afTextDir.set(id, 'h'), id); }
  });

  it('AQ7: a long name with & < > " stays well-formed (cut first, then escaped)', async () => {
    const before = await app.eval(() => { return model.nodes[0].partNumber; });
    for (const len of [110, 115, 118, 119]) {
      await app.eval(len => { model.nodes[0].partNumber = 'A'.repeat(len) + '&<B>"C'; render(); }, len);
      const { files } = await parts(app);
      expect(await parseErrors(app, files), 'name length ' + len).toEqual([]);
    }
    await app.eval(old => { model.nodes[0].partNumber = old; render(); }, before);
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
    const free = top.filter(e => e.localName === 'sp' && e.getElementsByTagNameNS(A, 'custGeom').length).map(s => { const ln = s.getElementsByTagNameNS(A, 'ln')[0]; return { color: ln?.getElementsByTagNameNS(A, 'srgbClr')[0]?.getAttribute('val'), alpha: !!ln?.getElementsByTagNameNS(A, 'alpha').length, dash: [...(ln?.getElementsByTagNameNS(A, 'ds') || [])].map(d => [+d.getAttribute('d'), +d.getAttribute('sp')]) }; });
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
    // dashed wires keep their pattern in line widths (6 4 at width 3.6 → 167 % / 111 %)
    expect(r.free.filter(f => f.dash.length).map(f => f.dash[0])).toContainEqual([166667, 111111]);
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
  it('VA3: what the picture hides stays out of the slide (a wire name repeating the pin beside it)', async () => {
    const own = await openApp(); await own.createProject('function');
    try {
      const pin = await own.eval(async () => { [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'))[0].click();
        createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 500)); select(null);
        const e = model.edges.find(e => (edgeLabel(e) || '') === '12 V'), pin = model.nodes.find(n => n.id === e.a.node).ports.find(p => p.id === e.a.port).name;
        e.name = pin; render(); commit(); await new Promise(r => setTimeout(r, 200)); return pin; });
      const xml = (await slide(own)).xml;
      expect(xml).not.toContain(`name="Wire name ${pin}"`);
      expect(xml).toContain('name="Wire name 5V0"');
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

  it('AQ11: with a block outside the frame, 「改匯出整張圖」 scales the whole drawing onto a 16:9 slide', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      select(null); window.afSlide.set({ on: true }); await wait(300);
      const L = window.afSlide.rect(), n = model.nodes[0], old = { x: n.x, y: n.y };
      n.x = Math.round(L.x + L.w + 200); n.y = Math.round(L.y + 50); render(); commit(); await wait(300);
      document.getElementById('exportBtn').click(); await wait(150);
      const fmt = document.getElementById('exportFormat'); fmt.value = 'pptx'; fmt.dispatchEvent(new Event('change', { bubbles: true })); await wait(100);
      let name = null; const real = window.downloadBlob; window.downloadBlob = (b, f) => { name = f; };
      document.getElementById('doExport').click(); await wait(200);
      const asked = !!document.getElementById('v2fSlideGuard');
      document.querySelector('#v2fSlideGuard button.primary')?.click();
      for (let i = 0; i < 60 && !name; i++) await wait(100);
      window.downloadBlob = real;
      const c = await window.afPptx.content(), xml = c.shapes.join(''), offs = [...xml.matchAll(/<a:off x="(-?\d+)" y="(-?\d+)"\/>/g)].map(m => [+m[1], +m[2]]);
      const out = offs.filter(([x, y]) => x < 0 || y < 0 || x > c.cx || y > c.cy).length;
      document.getElementById('exportDialog')?.close?.();
      n.x = old.x; n.y = old.y; window.afSlide.set({ on: false }); render(); commit();
      return { asked, name, slide: [c.cx, c.cy], out };
    });
    expect(r.asked).toBe(true);
    expect(r.name).toMatch(/\.pptx$/);
    expect(r.slide).toEqual([12192000, 6858000]);
    expect(r.out).toBe(0);
  });

  it('AX7c: area frame, line-count mark, hops, legend; library symbol and LCD module as pictures (PNG + SVG)', async () => {
    await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), ns = model.nodes;
      const x0 = Math.min(...ns.map(n => n.x)) - 30, y0 = Math.min(...ns.map(n => n.y)) - 50, left = ns.filter(n => n.x < x0 + 400);
      model.afFrames = [{ id: 'frP', title: '電源區', x: x0, y: y0, w: Math.max(...left.map(n => n.x + n.w)) + 20 - x0, h: Math.max(...left.map(n => n.y + n.h)) + 20 - y0, style: 'dash', color: 'teal' }];
      window.afSetWireLines(model.edges.find(e => e.kind !== 'power').id, 3);
      render(); commit(); await wait(100);
      window.afLineHops.set(true); localStorage.setItem('archflow-export-legend', '1');
      const v = document.getElementById('view').getBoundingClientRect();
      window.afLib.insert('res', { x: v.right - 120, y: v.bottom - 80 }); await wait(80);
      window.afLib.insert('blk_lcd', { x: v.right - 260, y: v.top + 120 }); await wait(150);
      select(null); render(); await wait(150);
    });
    const { files } = await parts(app);
    try {
      const xml = files.get('ppt/slides/slide1.xml').toString(), rels = files.get('ppt/slides/_rels/slide1.xml.rels').toString();
      const r = await app.eval((xml) => {
        const d = new DOMParser().parseFromString(xml, 'application/xml'), Pn = 'http://schemas.openxmlformats.org/presentationml/2006/main', A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
        const name = e => e.getElementsByTagNameNS(Pn, 'cNvPr')[0]?.getAttribute('name') || '', top = [...d.getElementsByTagNameNS(Pn, 'spTree')[0].children];
        const text = e => [...e.getElementsByTagNameNS(A, 't')].map(t => t.textContent).join('');
        const area = top.find(e => name(e) === 'Area 電源區'), legend = top.find(e => name(e) === 'Legend');
        return {
          area: area && [...area.children].filter(c => c.localName === 'sp').map(c => [name(c), text(c)]),
          lineCount: top.filter(e => name(e).startsWith('Line count')).map(text).join(''),
          hops: top.filter(e => name(e) === 'Wire' && e.getElementsByTagNameNS(A, 'cubicBezTo').length).length,
          legend: legend && [...legend.children].filter(c => c.localName === 'sp').map(text).filter(Boolean),
          // AQ23: the legend's top edge (EMU); it was above the slide (about −5.6 pt)
          legendY: legend && +legend.getElementsByTagNameNS(A, 'off')[0].getAttribute('y'),
          // LB4: a part with texts is a group (picture + text boxes); the picture is described by the part's name
          lcd: (g => g && { kids: [...g.children].filter(c => c.localName === 'sp' || c.localName === 'pic').map(c => [c.localName, name(c), text(c)]), rot: [...g.children].filter(c => c.getElementsByTagNameNS(A, 'xfrm')[0]?.getAttribute('rot')).map(c => [text(c), +c.getElementsByTagNameNS(A, 'xfrm')[0].getAttribute('rot')]) })(top.find(e => e.localName === 'grpSp' && name(e) === 'Symbol 12.9 inch Display')),
          pics: [...d.getElementsByTagNameNS(Pn, 'pic')].map(e => ({ name: e.getElementsByTagNameNS(Pn, 'cNvPr')[0].getAttribute('descr'), png: e.getElementsByTagNameNS(A, 'blip')[0].getAttribute('r:embed'), svg: e.getElementsByTagNameNS('http://schemas.microsoft.com/office/drawing/2016/SVG/main', 'svgBlip')[0]?.getAttribute('r:embed') })),
        };
      }, xml);
      expect(r.area).toEqual([['Frame', ''], ['Tab', '電源區']]);
      expect(r.lineCount).toBe('3');
      expect(r.hops).toBeGreaterThan(0);
      expect(r.legend).toEqual(['電源', '訊號', '匯流排']);
      expect(r.legendY).toBeGreaterThanOrEqual(0);
      expect(r.pics.map(p => p.name).sort()).toEqual(['12.9 inch Display', '電阻']);
      // LB4 (user 2026-12-15: TDDI 文字會跑掉 且不能編輯): the module's texts are text boxes over the picture, the IC name
      // turned like on the canvas (270°: bottom to top), and none of them is left in the picture's SVG
      expect(r.lcd.kids[0][0]).toBe('pic');
      const lcdTexts = r.lcd.kids.filter(k => k[0] === 'sp').map(k => k[2]);
      expect(lcdTexts).toContain('TDDI 1');
      expect(lcdTexts).toContain('12.9 inch Display');
      expect(r.lcd.rot).toContainEqual(['TDDI 1', 270 * 60000]);
      const lcdSvg = files.get('ppt/media/' + new RegExp(`Id="${r.pics.find(p => p.name.includes('Display')).svg}"[^>]*Target="\\.\\./media/([^"]+)"`).exec(rels)[1]).toString();
      expect(lcdSvg).not.toMatch(/<text/);
      for (const p of r.pics) {
        const target = n => new RegExp(`Id="${n}"[^>]*Target="\\.\\./media/([^"]+)"`).exec(rels)?.[1];
        const png = files.get('ppt/media/' + target(p.png)), svg = files.get('ppt/media/' + target(p.svg));
        expect(png.subarray(1, 4).toString()).toBe('PNG');
        expect(svg.toString()).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
      }
      // the LCD picture is drawn (not a blank PNG): count opaque pixels in the page
      const lcdPng = files.get('ppt/media/' + new RegExp(`Id="${r.pics.find(p => p.name.includes('Display')).png}"[^>]*Target="\\.\\./media/([^"]+)"`).exec(rels)[1]);
      const opaque = await app.eval(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n / (d.length / 4); }, lcdPng.toString('base64'));
      expect(opaque).toBeGreaterThan(0.3);
      expect(await parseErrors(app, files)).toEqual([]);
      expect(files.get('[Content_Types].xml').toString()).toContain('<Default Extension="svg" ContentType="image/svg+xml"/>');
    } finally {
      await app.eval(() => { window.afLineHops.set(false); localStorage.removeItem('archflow-export-legend'); });
    }
    expect(app.errors).toEqual([]);
  });

  it('AX7d: fonts of 版面與字體 in the theme and the runs; Chinese runs marked zh-TW; the file named after project and design', async () => {
    const r = await app.eval(async () => {
      const keep = { ...model.theme }; model.theme = cleanTheme({ ...model.theme, english: 'Arial', chinese: 'Microsoft JhengHei' }); render();
      try {
        const b = await window.afPptx.build(), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
        return { b64: btoa(s), project: projectMeta.name, design: currentDesign().name };
      } finally { model.theme = keep; render(); }
    });
    const files = readZip(Buffer.from(r.b64, 'base64')), slide = files.get('ppt/slides/slide1.xml').toString(), theme = files.get('ppt/theme/theme1.xml').toString();
    expect(theme).toContain('<a:latin typeface="Arial" pitchFamily="34" charset="0"/><a:ea typeface="Microsoft JhengHei" pitchFamily="34" charset="-120"/>');
    expect(slide).toContain('<a:latin typeface="Arial"');
    expect(slide).not.toContain('Noto Sans');
    expect(slide).toMatch(/<a:rPr lang="zh-TW" altLang="en-US"[^>]*>(?:(?!<\/a:rPr>).)*<\/a:rPr><a:t>車用電池<\/a:t>/);
    expect(slide).toMatch(/<a:rPr lang="en-US"[^>]*>(?:(?!<\/a:rPr>).)*<\/a:rPr><a:t>MCU<\/a:t>/);
    // the download is named like the images (engine L562): project - design.pptx
    const name = await app.eval(async () => {
      const a = HTMLAnchorElement.prototype.click; let n = null; HTMLAnchorElement.prototype.click = function () { n = this.download; };
      try { await exportDiagram('pptx'); } finally { HTMLAnchorElement.prototype.click = a; }
      return n;
    });
    const expected = (r.project && r.project !== r.design ? r.project + ' - ' + r.design : r.design) + '.pptx';
    expect(name).toBe(expected);
  });

  it('AX7d: other designs do not offer PowerPoint; a remembered PowerPoint choice falls back to PNG', async () => {
    const own = await openApp(); await own.createProject('fishbone');
    try {
      const r = await own.eval(async () => {
        const sel = document.getElementById('exportFormat'); sel.value = 'pptx';
        document.getElementById('exportBtn').click(); await new Promise(r => setTimeout(r, 50));
        const opt = sel.querySelector('option[value="pptx"]'), out = { hidden: opt.hidden, disabled: opt.disabled, value: sel.value };
        document.getElementById('exportDialog').close(); return out;
      });
      expect(r).toEqual({ hidden: true, disabled: true, value: 'png' });
      expect(own.errors).toEqual([]);
    } finally { await own.close(); }
    const back = await app.eval(async () => { document.getElementById('exportBtn').click(); await new Promise(r => setTimeout(r, 50)); const o = document.querySelector('#exportFormat option[value="pptx"]'); document.getElementById('exportDialog').close(); return o.hidden || o.disabled; });
    expect(back).toBe(false);
  });
});
