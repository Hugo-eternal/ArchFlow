/**
 * @patch AX7a
 * @title 匯出可編輯的 PowerPoint（.pptx）：打包（zip、內容類型、簡報、母片、版面、佈景主題、投影片）與匯出對話框的格式選項
 * @layer engine
 */
// AX7 (user 2026-12-12; docs/ax7-pptx-evaluation.md): the architecture design as an editable PowerPoint file. No
// library: a .pptx is a zip of XML parts, written with the browser's CompressionStream like the RSI BOM tool's
// .xlsx. exportDiagram('pptx') (engine L396) downloads window.afPptx.build(). This file holds the package; the
// slide's shapes come from pptxContent() (AX7b onward). Units: EMU, 12700 per point; the app's 1 px is 1 pt (as the
// slide frame, patch SF).
const PPTX_EMU = 12700, PPTX_W = 12192000, PPTX_H = 6858000;   // 16:9, 960 × 540 pt
const pptxEsc = (s) => String(s ?? '').replace(AF_BAD_CHARS, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const PPTX_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const PPTX_NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const PPTX_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function pptxCrc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = PPTX_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function pptxDeflate(bytes) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
/** A zip of Map name → string | Uint8Array (deflated), as a Blob of the given type. */
async function pptxZip(files, type) {
  const enc = new TextEncoder(), now = new Date(), parts = [], central = []; let offset = 0;
  const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, date = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
  for (const [name, value] of files) {
    const data = typeof value === 'string' ? enc.encode(value) : value, packed = await pptxDeflate(data), nm = enc.encode(name), crc = pptxCrc32(data);
    const loc = new Uint8Array(30), lv = new DataView(loc.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 8, true); lv.setUint16(10, time, true); lv.setUint16(12, date, true);
    lv.setUint32(14, crc, true); lv.setUint32(18, packed.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, nm.length, true);
    const cen = new Uint8Array(46), cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 8, true); cv.setUint16(12, time, true); cv.setUint16(14, date, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, packed.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, nm.length, true); cv.setUint32(42, offset, true);
    parts.push(loc, nm, packed); central.push(cen, nm); offset += 30 + nm.length + packed.length;
  }
  const size = central.reduce((n, b) => n + b.length, 0), end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.size, true); ev.setUint16(10, files.size, true); ev.setUint32(12, size, true); ev.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end], { type });
}
function pptxRels(list) {
  return PPTX_XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + list.map(([id, type, target]) => `<Relationship Id="${id}" Type="${type.includes('/') ? type : 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/' + type}" Target="${target}"/>`).join('') + '</Relationships>';
}
/* AX7d: the fonts of 版面與字體 (model.theme: english → latin, chinese → East Asian), as the drawing uses them. A browser
 * cannot embed a font in a .pptx; where the font is missing, PowerPoint substitutes one, guided by the pitch family
 * (34 = proportional sans) and, for the East Asian font, the Traditional Chinese character set (136, written -120).
 * The built-in Source Han Sans TC is written under that name too (installed on many computers as such). */
function pptxFonts() {
  let t = null; try { t = typeof cleanTheme === 'function' ? cleanTheme(model.theme) : model.theme; } catch (e) { t = null; }
  return { latin: String(t?.english || 'Noto Sans'), ea: String(t?.chinese || t?.english || 'Noto Sans TC') };
}
const pptxFontXml = (f) => `<a:latin typeface="${pptxEsc(f.latin)}" pitchFamily="34" charset="0"/><a:ea typeface="${pptxEsc(f.ea)}" pitchFamily="34" charset="-120"/><a:cs typeface="${pptxEsc(f.latin)}" pitchFamily="34" charset="0"/>`;
// a run's language: Chinese where it has CJK characters (so PowerPoint does not mark it as misspelt English)
const PPTX_CJK = /[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;
const pptxLang = (text) => PPTX_CJK.test(text) ? 'lang="zh-TW" altLang="en-US"' : 'lang="en-US"';
function pptxTheme(f) {
  const clr = (n, v) => `<a:${n}><a:srgbClr val="${v}"/></a:${n}>`, fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const font = pptxFontXml(f) + '<a:font script="Hant" typeface="' + pptxEsc(f.ea) + '"/>';
  return PPTX_XML + `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="ArchFlow"><a:themeElements>` +
    `<a:clrScheme name="ArchFlow">${clr('dk1', '000000')}${clr('lt1', 'FFFFFF')}${clr('dk2', '1F2D3D')}${clr('lt2', 'EEF2F6')}${clr('accent1', '2B5C8A')}${clr('accent2', 'A14D0A')}${clr('accent3', '0F766E')}${clr('accent4', '6D28D9')}${clr('accent5', '536B8C')}${clr('accent6', '9A4A1E')}${clr('hlink', '2B5C8A')}${clr('folHlink', '6D28D9')}</a:clrScheme>` +
    `<a:fontScheme name="ArchFlow"><a:majorFont>${font}</a:majorFont><a:minorFont>${font}</a:minorFont></a:fontScheme>` +
    `<a:fmtScheme name="ArchFlow"><a:fillStyleLst>${fill}${fill}${fill}</a:fillStyleLst><a:lnStyleLst><a:ln w="9525">${fill}</a:ln><a:ln w="12700">${fill}</a:ln><a:ln w="19050">${fill}</a:ln></a:lnStyleLst>` +
    `<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst>${fill}${fill}${fill}</a:bgFillStyleLst></a:fmtScheme>` +
    `</a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;
}
const PPTX_ROOT = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
/** Every part of a one-slide presentation. content: { cx, cy, shapes: [xml], media: [[name, bytes, contentType]], title }. */
function pptxPackage(content, fonts) {
  const { cx, cy, shapes = [], media = [], title = 'ArchFlow' } = content;
  const ext = [...new Set(media.map(([name, , type]) => name.split('.').pop() + '|' + type))].map((k) => { const [e, t] = k.split('|'); return `<Default Extension="${e}" ContentType="${t}"/>`; }).join('');
  const ov = (part, type) => `<Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.${type}"/>`;
  const files = new Map([
    ['[Content_Types].xml', PPTX_XML + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ext}` +
      ov('/ppt/presentation.xml', 'presentationml.presentation.main+xml') + ov('/ppt/slideMasters/slideMaster1.xml', 'presentationml.slideMaster+xml') + ov('/ppt/slideLayouts/slideLayout1.xml', 'presentationml.slideLayout+xml') +
      ov('/ppt/slides/slide1.xml', 'presentationml.slide+xml') + ov('/ppt/theme/theme1.xml', 'theme+xml') + ov('/docProps/app.xml', 'extended-properties+xml') +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
    ['_rels/.rels', pptxRels([['rId1', 'officeDocument', 'ppt/presentation.xml'], ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['rId3', 'extended-properties', 'docProps/app.xml']])],
    ['docProps/core.xml', PPTX_XML + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${pptxEsc(title)}</dc:title><dc:creator>ArchFlow</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`],
    ['docProps/app.xml', PPTX_XML + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>ArchFlow</Application><Slides>1</Slides></Properties>'],
    ['ppt/presentation.xml', PPTX_XML + `<p:presentation ${PPTX_NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst><p:sldSz cx="${cx}" cy="${cy}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`],
    ['ppt/_rels/presentation.xml.rels', pptxRels([['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ['rId2', 'slide', 'slides/slide1.xml'], ['rId3', 'theme', 'theme/theme1.xml']])],
    ['ppt/slideMasters/slideMaster1.xml', PPTX_XML + `<p:sldMaster ${PPTX_NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${PPTX_ROOT}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`],
    ['ppt/slideMasters/_rels/slideMaster1.xml.rels', pptxRels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml']])],
    ['ppt/slideLayouts/slideLayout1.xml', PPTX_XML + `<p:sldLayout ${PPTX_NS} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${PPTX_ROOT}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`],
    ['ppt/slideLayouts/_rels/slideLayout1.xml.rels', pptxRels([['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']])],
    ['ppt/slides/slide1.xml', PPTX_XML + `<p:sld ${PPTX_NS}><p:cSld><p:spTree>${PPTX_ROOT}${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`],
    ['ppt/slides/_rels/slide1.xml.rels', pptxRels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ...media.map(([name], i) => ['rIdM' + (i + 1), 'image', '../media/' + name])])],
    ['ppt/theme/theme1.xml', pptxTheme(fonts)],
  ]);
  for (const [name, bytes] of media) files.set('ppt/media/' + name, bytes);
  return files;
}
/* ── AX7b: the slide, converted from the image export ──────────────────────────────────────────────────────────
 * The source is exportSvgDocument(false), the document the PNG / SVG export draws, so the file shows exactly what the
 * picture shows (wire-name placement, hidden pin names, faded wires of the other view, metrics). It is put in the page
 * off screen for a moment so the browser resolves styles and measures text. Each block's pieces (its <g>: body,
 * top bar, metrics band, texts) become one PowerPoint group, with the texts as paragraphs inside the body or band
 * shape (editable, centred), plus the block's pin names (user 2026-12-12: 「方塊不能整組拖曳」 in the prototype).
 * Wires are freeform lines (they do not follow a moved block: PowerPoint connectors bend at most three times and
 * re-route on their own). Size: the slide frame when it is on (1 px = 1 pt, its position), otherwise the drawing is
 * fitted into a 16:9 slide (never enlarged). */
const PPTX_CM = 360000;
function pptxHex(c) {
  if (!c) return null; c = String(c).trim();
  let m = c.match(/^#([0-9a-f]{6})$/i); if (m) return m[1].toUpperCase();
  m = c.match(/^#([0-9a-f]{3})$/i); if (m) return m[1].split('').map((x) => x + x).join('').toUpperCase();
  m = c.match(/^rgba?\(([^)]+)\)/); if (m) { const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); if (v.length >= 4 && v[3] === 0) return null; return v.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join('').toUpperCase(); }
  return null;
}
/** The placement of world coordinates on the slide: { cx, cy (EMU), X(x), Y(y), L(len) (EMU), s (scale), pt(px) (font size in 1/100 pt) }. */
function pptxPlacement(box) {
  const c = typeof slideConf === 'function' ? slideConf() : { on: false };
  // AQ11 (user 2026-12-13: A): the slide is the frame only while the export page is the slide frame; 「改匯出整張圖」
  // (88-slide-export-guard.js) picks another page, and then the whole drawing is scaled onto a 16:9 slide as without a frame
  const opt = document.getElementById('v2fSlideOpt'), frame = c.on && (!opt || opt.selected);
  let cx = PPTX_W, cy = PPTX_H, s = 1, bx = box.x, by = box.y, mx = 0, my = 0;
  if (frame) { cx = Math.round(c.w * PPTX_CM); cy = Math.round(c.h * PPTX_CM); }
  const W = cx / PPTX_EMU, H = cy / PPTX_EMU;
  if (frame && !c.fit) { const r = slideRect(c); if (r) { bx = r.x; by = r.y; } }
  else { const M = 24; s = Math.min(1, (W - 2 * M) / Math.max(1, box.w), (H - 2 * M) / Math.max(1, box.h)); mx = (W - box.w * s) / 2; my = (H - box.h * s) / 2; }
  const E = (v) => Math.round(v * PPTX_EMU);
  return { cx, cy, s, X: (x) => E((x - bx) * s + mx), Y: (y) => E((y - by) * s + my), L: (v) => E(v * s), pt: (px) => Math.max(100, Math.round(px * s * 100)) };
}
/** SVG path data → absolute segments [{t:'M'|'L'|'C'|'Z', p:[x,y,...]}] (arcs become cubic Béziers). */
function pptxPath(d) {
  const out = [], nums = (str) => (str.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || []).map(Number);
  let x = 0, y = 0, sx = 0, sy = 0;
  for (const [, cmd, args] of d.matchAll(/([MmLlHhVvCcQqAaZz])([^MmLlHhVvCcQqAaZz]*)/g)) {
    const a = nums(args), rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (C === 'Z') { out.push({ t: 'Z' }); x = sx; y = sy; continue; }
    const step = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, A: 7 }[C];
    for (let i = 0; i + step <= a.length; i += step) {
      const v = a.slice(i, i + step);
      if (C === 'M' || C === 'L') { const nx = v[0] + (rel ? x : 0), ny = v[1] + (rel ? y : 0); out.push({ t: C === 'M' && i === 0 ? 'M' : 'L', p: [nx, ny] }); x = nx; y = ny; if (C === 'M' && i === 0) { sx = x; sy = y; } }
      else if (C === 'H') { x = v[0] + (rel ? x : 0); out.push({ t: 'L', p: [x, y] }); }
      else if (C === 'V') { y = v[0] + (rel ? y : 0); out.push({ t: 'L', p: [x, y] }); }
      else if (C === 'C') { const q = v.map((n, k) => n + (rel ? (k % 2 ? y : x) : 0)); out.push({ t: 'C', p: q }); x = q[4]; y = q[5]; }
      else if (C === 'Q') { const q = v.map((n, k) => n + (rel ? (k % 2 ? y : x) : 0)); out.push({ t: 'C', p: [x + 2 / 3 * (q[0] - x), y + 2 / 3 * (q[1] - y), q[2] + 2 / 3 * (q[0] - q[2]), q[3] + 2 / 3 * (q[1] - q[3]), q[2], q[3]] }); x = q[2]; y = q[3]; }
      else if (C === 'A') { const ex = v[5] + (rel ? x : 0), ey = v[6] + (rel ? y : 0); for (const c of pptxArc(x, y, v[0], v[1], v[2], v[3], v[4], ex, ey)) out.push({ t: 'C', p: c }); x = ex; y = ey; }
    }
  }
  return out;
}
/** An SVG arc as cubic Béziers (the usual endpoint-to-centre conversion). */
function pptxArc(x1, y1, rx, ry, phi, large, sweep, x2, y2) {
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [[x1, y1, x2, y2, x2, y2]];
  rx = Math.abs(rx); ry = Math.abs(ry); const f = phi * Math.PI / 180, cf = Math.cos(f), sf = Math.sin(f);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, x1p = cf * dx + sf * dy, y1p = -sf * dx + cf * dy;
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry); if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p, den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den)), cxp = k * rx * y1p / ry, cyp = -k * ry * x1p / rx;
  const cx = cf * cxp - sf * cyp + (x1 + x2) / 2, cy = sf * cxp + cf * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  let t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry), dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI; else if (sweep && dt < 0) dt += 2 * Math.PI;
  const n = Math.ceil(Math.abs(dt) / (Math.PI / 2)), h = dt / n, out = [], kk = 4 / 3 * Math.tan(h / 4);
  const pt = (t) => [cx + rx * Math.cos(t) * cf - ry * Math.sin(t) * sf, cy + rx * Math.cos(t) * sf + ry * Math.sin(t) * cf];
  const dpt = (t) => [-rx * Math.sin(t) * cf - ry * Math.cos(t) * sf, -rx * Math.sin(t) * sf + ry * Math.cos(t) * cf];
  for (let i = 0; i < n; i++) { const a = t1 + i * h, b = a + h, [ax, ay] = pt(a), [bx, by] = pt(b), [dax, day] = dpt(a), [dbx, dby] = dpt(b); out.push([ax + kk * dax, ay + kk * day, bx - kk * dbx, by - kk * dby, bx, by]); }
  return out;
}
/** Builds the slide's shape XML; one instance per export. */
function pptxWriter(P, fonts) {
  let id = 2;
  const esc = pptxEsc, E = (v) => Math.round(v);
  const nv = (name, extra = '', descr = '') => `<p:nvSpPr><p:cNvPr id="${id++}" name="${esc(afCut(name, 120))}"${descr ? ` descr="${esc(afCut(descr, 250))}"` : ''}/><p:cNvSpPr${extra}/><p:nvPr/></p:nvSpPr>`;
  const xfrm = (x, y, w, h, rot = 0) => `<a:xfrm${rot ? ` rot="${Math.round(((rot % 360) + 360) % 360 * 60000)}"` : ''}><a:off x="${E(x)}" y="${E(y)}"/><a:ext cx="${Math.max(1, E(w))}" cy="${Math.max(1, E(h))}"/></a:xfrm>`;
  const color = (hex, alpha) => `<a:srgbClr val="${hex}">${alpha < 0.999 ? `<a:alpha val="${Math.round(alpha * 100000)}"/>` : ''}</a:srgbClr>`;
  const fill = (f) => f ? `<a:solidFill>${color(f.hex, f.alpha)}</a:solidFill>` : '<a:noFill/>';
  const line = (l) => !l ? '<a:ln><a:noFill/></a:ln>' : `<a:ln w="${Math.max(3175, P.L(l.w))}"${l.cap ? ` cap="${l.cap}"` : ''}><a:solidFill>${color(l.hex, l.alpha)}</a:solidFill>${l.dash ? `<a:custDash>${l.dash.map((v, i, a) => i % 2 ? '' : `<a:ds d="${Math.max(1, Math.round(v / l.w * 100000))}" sp="${Math.max(1, Math.round(a[i + 1] / l.w * 100000))}"/>`).join('')}</a:custDash>` : ''}${l.join === 'round' ? '<a:round/>' : '<a:miter lim="800000"/>'}${l.head ? '<a:headEnd type="triangle" w="med" len="med"/>' : ''}${l.tail ? '<a:tailEnd type="triangle" w="med" len="med"/>' : ''}</a:ln>`;
  const font = pptxFontXml(fonts);
  const run = (r) => `<a:r><a:rPr ${pptxLang(r.text)} sz="${P.pt(r.size)}"${r.bold ? ' b="1"' : ''} dirty="0"><a:solidFill>${color(r.hex, r.alpha)}</a:solidFill>${font}</a:rPr><a:t>${esc(r.text)}</a:t></a:r>`;
  const paras = (lines, algn) => lines.map((l) => `<a:p><a:pPr algn="${l.algn || algn}"/>${l.runs.map(run).join('')}<a:endParaRPr ${pptxLang(l.runs.map((r) => r.text).join(''))} sz="${P.pt(l.runs[0]?.size || 12)}" dirty="0"/></a:p>`).join('');
  const body = (lines, algn, ins = {}) => `<p:txBody><a:bodyPr${ins.vert ? ` vert="${ins.vert}"` : ''} wrap="${ins.wrap || 'square'}" lIns="${P.L(ins.l ?? 4)}" tIns="${P.L(ins.t ?? 2)}" rIns="${P.L(ins.r ?? 4)}" bIns="${P.L(ins.b ?? 2)}" anchor="ctr" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>${lines.length ? paras(lines, algn) : '<a:p><a:endParaRPr lang="en-US" dirty="0"/></a:p>'}</p:txBody>`;
  return {
    /** rect / roundRect / ellipse with optional text */
    shape(name, geom, box, f, l, lines = null, algn = 'ctr', ins) {
      const g = geom.prst === 'roundRect' ? `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ${Math.round(geom.adj)}"/></a:avLst></a:prstGeom>` : `<a:prstGeom prst="${geom.prst}"><a:avLst/></a:prstGeom>`;
      return `<p:sp>${nv(name)}<p:spPr>${xfrm(P.X(box.x), P.Y(box.y), P.L(box.w), P.L(box.h))}${g}${fill(f)}${line(l)}</p:spPr>${lines ? body(lines, algn, ins) : ''}</p:sp>`;
    },
    /** freeform from absolute segments in world coordinates */
    path(name, segs, f, l) {
      const pts = segs.flatMap((s) => s.p ? Array.from({ length: s.p.length / 2 }, (_, i) => [s.p[2 * i], s.p[2 * i + 1]]) : []);
      if (!pts.length) return '';
      const x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), x1 = Math.max(...pts.map((p) => p[0])), y1 = Math.max(...pts.map((p) => p[1]));
      const W = Math.max(1, P.L(x1 - x0)), H = Math.max(1, P.L(y1 - y0)), pt = (x, y) => `<a:pt x="${P.L(x - x0)}" y="${P.L(y - y0)}"/>`;
      const d = segs.map((s) => s.t === 'M' ? `<a:moveTo>${pt(s.p[0], s.p[1])}</a:moveTo>` : s.t === 'L' ? `<a:lnTo>${pt(s.p[0], s.p[1])}</a:lnTo>` : s.t === 'C' ? `<a:cubicBezTo>${pt(s.p[0], s.p[1])}${pt(s.p[2], s.p[3])}${pt(s.p[4], s.p[5])}</a:cubicBezTo>` : '<a:close/>').join('');
      return `<p:sp>${nv(name)}<p:spPr>${xfrm(P.X(x0), P.Y(y0), W, H)}<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${W}" h="${H}"${f ? '' : ' fill="none"'}>${d}</a:path></a:pathLst></a:custGeom>${fill(f)}${line(l)}</p:spPr></p:sp>`;
    },
    /** text box (no fill, no line, no wrap) */
    text(name, box, lines, algn, rot = 0) { return `<p:sp>${nv(name, ' txBox="1"')}<p:spPr>${xfrm(P.X(box.x), P.Y(box.y), P.L(box.w), P.L(box.h), rot)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>${body(lines, algn, { l: 0, t: 0, r: 0, b: 0, wrap: 'none' })}</p:sp>`; },
    /** picture: PNG (every reader) with the SVG for PowerPoint 2016+ (asvg:svgBlip), from the slide's media rIds */
    pic(name, box, png, svgId, descr) {
      const ext = svgId ? `<a:extLst><a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}"><asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="${svgId}"/></a:ext></a:extLst>` : '';
      return `<p:pic><p:nvPicPr><p:cNvPr id="${id++}" name="${esc(afCut(name, 120))}"${descr ? ` descr="${esc(afCut(descr, 250))}"` : ''}/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${png}">${ext}</a:blip><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(P.X(box.x), P.Y(box.y), P.L(box.w), P.L(box.h))}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
    },
    group(name, parts, box) {
      if (parts.length < 2) return parts.join('');
      const x = P.X(box.x), y = P.Y(box.y), w = Math.max(1, P.L(box.w)), h = Math.max(1, P.L(box.h));
      return `<p:grpSp><p:nvGrpSpPr><p:cNvPr id="${id++}" name="${esc(afCut(name, 120))}"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${h}"/><a:chOff x="${x}" y="${y}"/><a:chExt cx="${w}" cy="${h}"/></a:xfrm></p:grpSpPr>${parts.join('')}</p:grpSp>`;
    },
  };
}
/** Reads the off-screen export: styles and boxes of every drawn element, in world coordinates. */
function pptxReader(svg) {
  const root = svg.getScreenCTM().inverse();
  const toWorld = (el) => root.multiply(el.getScreenCTM());
  const pt = (m, x, y) => { const p = new DOMPoint(x, y).matrixTransform(m); return [p.x, p.y]; };
  const box = (el) => { const b = el.getBBox(), m = toWorld(el), c = [pt(m, b.x, b.y), pt(m, b.x + b.width, b.y), pt(m, b.x, b.y + b.height), pt(m, b.x + b.width, b.y + b.height)]; const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
  const op = (el) => { let o = 1; for (let n = el; n && n !== svg; n = n.parentElement) o *= +getComputedStyle(n).opacity || 0; return o; };
  const paint = (el, which) => { const cs = getComputedStyle(el), v = cs[which]; if (!v || v === 'none' || /url\(/.test(v)) return null; const hex = pptxHex(v); if (!hex) return null; return { hex, alpha: op(el) * (+cs[which + 'Opacity'] || (cs[which + 'Opacity'] === '0' ? 0 : 1)) }; };
  const stroke = (el) => {
    const s = paint(el, 'stroke'); if (!s) return null; const cs = getComputedStyle(el), m = toWorld(el), w = (parseFloat(cs.strokeWidth) || 1) * Math.hypot(m.a, m.b);
    if (!(w > 0)) return null;
    const da = cs.strokeDasharray && cs.strokeDasharray !== 'none' ? cs.strokeDasharray.split(/[ ,]+/).map(parseFloat).filter((n) => n > 0) : [];
    // the dash pattern itself (custDash, in line widths) with the same caps: square caps nearly close a 6-4 dash, as in the picture
    return { ...s, w, dash: da.length ? (da.length % 2 ? [...da, ...da] : da) : null, cap: cs.strokeLinecap === 'round' ? 'rnd' : cs.strokeLinecap === 'square' ? 'sq' : null, join: cs.strokeLinejoin, head: /url\(/.test(el.getAttribute('marker-start') || ''), tail: /url\(/.test(el.getAttribute('marker-end') || '') };
  };
  const textRun = (el) => { const cs = getComputedStyle(el), b = box(el), m = toWorld(el), f = paint(el, 'fill') || { hex: '2A3542', alpha: 1 };
    return { el, text: el.textContent, x: b.x, y: b.y, w: b.w, h: b.h, size: (parseFloat(cs.fontSize) || 14) * Math.hypot(m.a, m.b), bold: (parseInt(cs.fontWeight, 10) || 400) >= 600, hex: f.hex, alpha: f.alpha, anchor: cs.textAnchor, vert: Math.abs(m.b) > Math.abs(m.a) }; };
  return { box, paint, stroke, textRun, toWorld, pt };
}
/** Text runs → lines (same baseline), runs left to right, a space where the gap is wide. */
function pptxLines(runs) {
  const lines = [];
  for (const r of [...runs].sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2))) {
    const mid = r.y + r.h / 2, l = lines.find((x) => Math.abs(x.mid - mid) < Math.max(3, r.size * 0.35));
    if (l) l.runs.push(r); else lines.push({ mid, runs: [r] });
  }
  for (const l of lines) {
    l.runs.sort((a, b) => a.x - b.x);
    const out = [];
    l.runs.forEach((r, i) => { const prev = l.runs[i - 1]; if (prev && r.x - (prev.x + prev.w) > r.size * 0.15) out.push({ ...prev, text: ' ' }); out.push(r); });
    l.runs = out; l.x = Math.min(...l.runs.map((r) => r.x)); l.r = Math.max(...l.runs.map((r) => r.x + r.w));
  }
  return lines;
}
const pptxInside = (p, b, m = 0.5) => p[0] >= b.x - m && p[0] <= b.x + b.w + m && p[1] >= b.y - m && p[1] <= b.y + b.h + m;
function pptxConvert(svg, W, R, pics = new Map()) {
  const out = [], blockGroups = [];
  const main = [...svg.children].find((c) => c.tagName === 'g' && !c.classList.length) || svg;
  const conv = (el, name) => {   // one element (not a block group) → shape XML
    const tag = el.tagName.toLowerCase();
    if (getComputedStyle(el).visibility === 'hidden' && tag !== 'g') return '';   // hidden in the picture too (e.g. a wire name repeating a pin name)
    if (tag === 'path' || tag === 'line' || tag === 'polyline' || tag === 'polygon') {
      const d = tag === 'path' ? el.getAttribute('d') || '' : tag === 'line' ? `M${el.getAttribute('x1')},${el.getAttribute('y1')}L${el.getAttribute('x2')},${el.getAttribute('y2')}` : 'M' + (el.getAttribute('points') || '').trim().replace(/\s+/g, ' L') + (tag === 'polygon' ? 'Z' : '');
      const m = R.toWorld(el), segs = pptxPath(d).map((s) => s.p ? { t: s.t, p: s.p.flatMap((v, i, a) => i % 2 ? [] : R.pt(m, v, a[i + 1])) } : s);
      const f = R.paint(el, 'fill'), l = R.stroke(el); if (!f && !l) return '';
      return W.path(name, segs, f, l);
    }
    if (tag === 'rect' || tag === 'circle' || tag === 'ellipse') {
      const b = R.box(el), f = R.paint(el, 'fill'), l = R.stroke(el); if ((!f && !l) || b.w <= 0 || b.h <= 0) return '';
      const rx = tag === 'rect' ? (parseFloat(el.getAttribute('rx')) || 0) * Math.hypot(R.toWorld(el).a, R.toWorld(el).b) : 0;
      return W.shape(name, tag === 'rect' ? (rx > 0.5 ? { prst: 'roundRect', adj: rx / Math.min(b.w, b.h) * 100000 } : { prst: 'rect' }) : { prst: 'ellipse' }, b, f, l);
    }
    if (tag === 'text') { const r = R.textRun(el); if (!r.text.trim() || !r.w) return ''; const lines = pptxLines([r]); return W.text(name + ' ' + r.text, { x: r.x, y: r.y, w: r.w, h: r.h }, lines, r.anchor === 'middle' ? 'ctr' : r.anchor === 'end' ? 'r' : 'l'); }
    if (tag === 'g') return [...el.children].map((c) => conv(c, name)).join('');
    return '';
  };
  // a block: a plain <g> whose first drawn child is its body rectangle
  const isBlock = (g) => g.tagName === 'g' && !g.id && !g.classList.length && g.firstElementChild?.tagName === 'rect';
  const edgeName = (c) => c.classList.contains('netlabel') ? 'Wire name' : c.classList.contains('v2f-multi') ? 'Line count' : c.tagName === 'circle' ? 'Dot' : 'Wire';
  for (const el of main.children) {
    if (el.id === 'edges') { for (const c of el.children) out.push(conv(c, edgeName(c))); continue; }
    if (isBlock(el) || pics.has(el)) { blockGroups.push(el); out.push(null); continue; }
    if (el.classList.contains('af40-export')) { out.push(pptxFrame(el, W, R, conv)); continue; }
    out.push(conv(el, el.tagName === 'text' ? 'Text' : 'Shape'));
  }
  // the wire legend sits beside the drawing, outside its group
  for (const lg of svg.querySelectorAll(':scope > .v2f-export-legend')) {
    const parts = [...lg.children].map((c) => conv(c, c.tagName === 'text' ? 'Legend' : 'Legend key')).filter(Boolean);
    out.push(W.group('Legend', parts, R.box(lg)));
  }
  // pin names (export overlay) go with the nearest block
  const pins = [...svg.querySelectorAll('.port-label-overlay text')].filter((t) => getComputedStyle(t).visibility !== 'hidden').map((t) => R.textRun(t)).filter((r) => r.text.trim() && r.w);
  const blocks = blockGroups.map((g) => pics.has(g) ? { g, pic: pics.get(g), box: pics.get(g).box, pins: [] } : { g, rect: g.firstElementChild, box: R.box(g.firstElementChild), pins: [] });
  for (const p of pins) {
    let best = null, bd = Infinity; const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (const b of blocks) { const dx = Math.max(b.box.x - cx, 0, cx - b.box.x - b.box.w), dy = Math.max(b.box.y - cy, 0, cy - b.box.y - b.box.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = b; } }
    if (best && bd < 80) best.pins.push(p); else out.push(W.text('Pin ' + p.text, p, pptxLines([p]), p.anchor === 'middle' ? 'ctr' : p.anchor === 'end' ? 'r' : 'l'));
  }
  let k = 0;
  for (let i = 0; i < out.length; i++) if (out[i] === null) { const b = blocks[k++]; out[i] = b.pic ? pptxSymbol(b, W) : pptxBlock(b, W, R); }
  return out.filter(Boolean);
}
/** One block's <g> → one PowerPoint group: shapes with their texts as paragraphs. */
function pptxBlock(b, W, R) {
  const kids = [...b.g.children], rects = kids.filter((c) => c.tagName === 'rect').map((el) => ({ el, box: R.box(el) }));
  const runs = kids.filter((c) => c.tagName === 'text' && getComputedStyle(c).visibility !== 'hidden').map((t) => R.textRun(t)).filter((r) => r.text.trim());
  const home = new Map(rects.map((r) => [r.el, []])), loose = [];
  for (const r of runs) {   // a text belongs to the smallest rectangle that holds its middle
    const c = [r.x + r.w / 2, r.y + r.h / 2], hold = rects.filter((x) => pptxInside(c, x.box)).sort((m, n) => m.box.w * m.box.h - n.box.w * n.box.h)[0];
    if (hold) home.get(hold.el).push(r); else loose.push(r);
  }
  const title = runs.slice().sort((m, n) => n.size - m.size)[0]?.text || 'Block', parts = [];
  for (const el of kids) {
    if (el.tagName === 'text') continue;
    if (el.tagName !== 'rect') { const y = R.box(el).y; parts.push(pptxConvertOne(el, W, R, y < b.box.y + 6 ? 'Top bar' : 'Line')); continue; }
    // AQ24: vertical text (75-vertical-text.js: each column one text turned 90° clockwise) is a vertical text body,
    // one paragraph per column, right to left as on the canvas; it came out as horizontal lines
    const r = rects.find((x) => x.el === el), f = R.paint(el, 'fill'), l = R.stroke(el), mine = home.get(el), vert = mine.some((t) => t.vert);
    const lines = vert ? mine.slice().sort((a, b) => b.x - a.x).map((t) => ({ runs: [t], algn: 'ctr' })) : pptxLines(mine);
    if (!vert) for (const ln of lines) { const mid = (ln.x + ln.r) / 2, c = r.box.x + r.box.w / 2; ln.algn = Math.abs(mid - c) < Math.max(4, r.box.w * 0.08) ? 'ctr' : 'l'; }
    const rx = (parseFloat(el.getAttribute('rx')) || 0) * Math.hypot(R.toWorld(el).a, R.toWorld(el).b);
    // the body's text sits above the metrics band (a smaller rectangle at its bottom)
    const band = el === b.rect ? rects.find((x) => x.el !== el && x.box.y > r.box.y + r.box.h / 3 && x.box.w > r.box.w * 0.8) : null;
    const ins = { ...(band ? { b: r.box.y + r.box.h - band.box.y + 2, t: 4 } : { t: 4 }), ...(vert ? { vert: 'vert' } : {}) };
    parts.push(W.shape(el === b.rect ? title : 'Metrics', rx > 0.5 ? { prst: 'roundRect', adj: rx / Math.min(r.box.w, r.box.h) * 100000 } : { prst: 'rect' }, r.box, f, l, lines, 'ctr', ins));
  }
  for (const r of loose) parts.push(W.text('Text ' + r.text, r, pptxLines([r]), 'ctr'));
  for (const p of b.pins) parts.push(W.text('Pin ' + p.text, p, pptxLines([p]), p.anchor === 'middle' ? 'ctr' : p.anchor === 'end' ? 'r' : 'l'));
  const all = [b.box, ...b.pins.map((p) => p)], gx = Math.min(...all.map((x) => x.x)), gy = Math.min(...all.map((x) => x.y));
  const gb = { x: gx, y: gy, w: Math.max(...all.map((x) => x.x + x.w)) - gx, h: Math.max(...all.map((x) => x.y + x.h)) - gy };
  return W.group('Block ' + title, parts.filter(Boolean), gb);
}
/* ── AX7c: area frames, parts-library symbols and LCD modules ──
 * A frame (af40-export: outline, tab, title) is one group with its title inside the tab. A library symbol or LCD
 * module (af24-export) is a picture, cut out of the export with the export's markers: the PNG every program shows,
 * plus the SVG that PowerPoint 2016 and later draws sharp (user 2026-12-12: 「元件庫符號與 LCD 模組嵌入圖片」); its pin
 * names, if any, join it in a group. LB4 (user 2026-12-15: 「LCD 模組匯出成 PPT TDDI 文字會跑掉 且不能編輯」): the texts are
 * not in the picture but text boxes on it, in the same group, where the browser placed them (turned ones are turned
 * text boxes): editable, and placed without the SVG's dominant-baseline / rotate, which PowerPoint's SVG reader
 * does not follow (the IC name, centred with dominant-baseline="central" and turned, came out off the chip). */
function pptxFrame(el, W, R, conv) {
  const rects = [...el.children].filter((c) => c.tagName === 'rect').map((c) => ({ c, box: R.box(c) })).sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h);
  const texts = [...el.children].filter((c) => c.tagName === 'text').map((t) => R.textRun(t)).filter((r) => r.text.trim() && r.w);
  const title = texts.map((t) => t.text).join(' ') || 'Area', parts = [];
  for (const [i, { c, box }] of rects.entries()) {
    const inside = texts.filter((t) => i > 0 && pptxInside([t.x + t.w / 2, t.y + t.h / 2], box)), f = R.paint(c, 'fill'), l = R.stroke(c);
    const rx = (parseFloat(c.getAttribute('rx')) || 0) * Math.hypot(R.toWorld(c).a, R.toWorld(c).b);
    if (inside.length) for (const t of inside) texts.splice(texts.indexOf(t), 1);
    parts.push(W.shape(i ? 'Tab' : 'Frame', rx > 0.5 ? { prst: 'roundRect', adj: rx / Math.min(box.w, box.h) * 100000 } : { prst: 'rect' }, box, f, l, inside.length ? pptxLines(inside) : null, 'ctr', { l: 0, r: 0, t: 0, b: 0, wrap: 'none' }));
  }
  for (const t of texts) parts.push(W.text('Text ' + t.text, t, pptxLines([t]), 'l'));
  for (const c of el.children) if (c.tagName !== 'rect' && c.tagName !== 'text') parts.push(conv(c, 'Shape'));
  return W.group('Area ' + title, parts.filter(Boolean), R.box(el));
}
/** The model node drawn by a symbol group: the library part whose box overlaps it most. */
function pptxSymbolNode(box) {
  let best = null, ba = 0;
  for (const n of (typeof model === 'object' && model?.nodes) || []) {
    if (!n.afSym) continue;
    const ox = Math.min(n.x + n.w, box.x + box.w) - Math.max(n.x, box.x), oy = Math.min(n.y + n.h, box.y + box.h) - Math.max(n.y, box.y);
    if (ox > 0 && oy > 0 && ox * oy > ba) { ba = ox * oy; best = n; }
  }
  return best;
}
function pptxSymbolName(n) {
  if (!n) return 'Symbol';
  try { if (n.afSym === 'lcd' && window.afLcd) return window.afLcd.name(n) || 'LCD'; } catch (e) { /* keep the title */ }
  return (n.partNumber || n.title || n.afSym || 'Symbol').trim();
}
/** Each symbol group → { box (world, padded), svg (standalone document), png (bytes) }. */
async function pptxSymbolPictures(svg, R) {
  const main = [...svg.children].find((c) => c.tagName === 'g' && !c.classList.length) || svg, defs = svg.querySelector('defs');
  const out = new Map();
  for (const g of main.querySelectorAll(':scope > g.af24-export')) {
    const b = R.box(g); if (!(b.w > 0 && b.h > 0)) continue;
    const pad = 2, box = { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad };
    const texts = [...g.querySelectorAll('text')].filter((t) => getComputedStyle(t).visibility !== 'hidden' && getComputedStyle(t).display !== 'none').map((t) => pptxTurnedRun(t, R)).filter((r) => r.text.trim() && r.w);
    const art = pptxInlineStyles(g); for (const t of art.querySelectorAll('text')) t.remove();   // LB4: the texts become text boxes
    const src = `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" width="${box.w}" height="${box.h}">${defs ? new XMLSerializer().serializeToString(defs) : ''}${new XMLSerializer().serializeToString(art)}</svg>`;
    const k = Math.max(1, Math.min(4, 2000 / Math.max(box.w, box.h)));
    let png = null;
    try { png = await pptxRaster(src, Math.ceil(box.w * k), Math.ceil(box.h * k)); } catch (e) { png = null; }
    if (!png) continue;   // a symbol that cannot be drawn stays as shapes
    const node = pptxSymbolNode(b);
    out.set(g, { box, svg: new TextEncoder().encode(src), png, name: pptxSymbolName(node), texts });
  }
  return out;
}
/** A text run with its turn: rot (degrees, clockwise as in PowerPoint) and, when turned, the unturned box around the
 *  same centre (PowerPoint turns a shape about its centre), e.g. the IC name (−90°) and the diagonal size (about −60°). */
function pptxTurnedRun(el, R) {
  const r = R.textRun(el), m = R.toWorld(el), rot = Math.atan2(m.b, m.a) * 180 / Math.PI;
  if (Math.abs(rot) < 0.5) return { ...r, rot: 0 };
  const b = el.getBBox(), k = Math.hypot(m.a, m.b), [cx, cy] = R.pt(m, b.x + b.width / 2, b.y + b.height / 2), w = b.width * k, h = b.height * k;
  return { ...r, rot, x: cx - w / 2, y: cy - h / 2, w, h };
}
// a copy of the group with the page's computed styles written on each element (class rules do not reach a lone picture)
// (not visibility: the off-screen host hides everything). A text drawn stroke-first (paint-order: a halo that keeps it
// readable over lines) becomes two texts, the halo under the fill: LibreOffice and older readers ignore paint-order.
const PPTX_STYLE = ['fill', 'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'display'];
function pptxInlineStyles(g) {
  const copy = g.cloneNode(true), src = [g, ...g.querySelectorAll('*')], dst = [copy, ...copy.querySelectorAll('*')];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el), d = dst[i];
    d.setAttribute('style', PPTX_STYLE.map((k) => `${k}:${cs.getPropertyValue(k)}`).filter((x) => !/:\s*$/.test(x)).join(';')); d.removeAttribute('class');
    if (el.tagName === 'text' && /^stroke/.test(cs.paintOrder || '') && cs.stroke !== 'none') {
      d.removeAttribute('paint-order'); const halo = d.cloneNode(true);
      d.setAttribute('style', d.getAttribute('style') + ';stroke:none'); d.removeAttribute('stroke'); d.before(halo);
    }
  });
  return copy;
}
async function pptxRaster(src, w, h) {
  const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise((ok, bad) => { img.onload = ok; img.onerror = () => bad(new Error('svg')); img.src = url; });
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
    return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
  } finally { URL.revokeObjectURL(url); }
}
function pptxSymbol(b, W) {
  const s = b.pic, parts = [W.pic(b.pins.length || s.texts.length ? 'Picture' : 'Symbol ' + s.name, s.box, s.png_id, s.svg_id, s.name)];
  for (const t of s.texts) {   // a turned text is a turned text box (its box is the unturned one)
    const algn = t.rot || t.anchor === 'middle' ? 'ctr' : t.anchor === 'end' ? 'r' : 'l';
    parts.push(W.text('Text ' + t.text, t, [{ runs: [t], algn }], algn, t.rot));
  }
  for (const p of b.pins) parts.push(W.text('Pin ' + p.text, p, pptxLines([p]), p.anchor === 'middle' ? 'ctr' : p.anchor === 'end' ? 'r' : 'l'));
  const all = [s.box, ...b.pins], gx = Math.min(...all.map((x) => x.x)), gy = Math.min(...all.map((x) => x.y));
  return W.group('Symbol ' + s.name, parts, { x: gx, y: gy, w: Math.max(...all.map((x) => x.x + x.w)) - gx, h: Math.max(...all.map((x) => x.y + x.h)) - gy });
}
let pptxConvertOne = () => '';   // set by pptxConvert's element converter for block parts (paths: top bar, band line)
/** The slide: its size and shapes, from the image export. */
async function pptxContent(fonts) {
  const doc = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml').documentElement;
  const vb = (doc.getAttribute('viewBox') || '0 0 0 0').split(/\s+/).map(Number), pad = 48;
  // AQ23: the wire legend (74-export-legend.js) sits 16 below the top of the 32 added above the drawing, inside the 48
  // trimmed off every side, so on a slide filled by the drawing it was 5.6 pt above the slide; with it only 8 is trimmed there
  const top = doc.querySelector(':scope > .v2f-export-legend') ? 8 : pad;
  const P = pptxPlacement({ x: vb[0] + pad, y: vb[1] + top, w: Math.max(1, vb[2] - 2 * pad), h: Math.max(1, vb[3] - pad - top) });
  const host = document.createElement('div'); host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'all:initial;position:fixed;left:-100000px;top:0;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
  const svg = document.importNode(doc, true); svg.setAttribute('width', vb[2]); svg.setAttribute('height', vb[3]); svg.style.visibility = 'visible'; host.attachShadow({ mode: 'open' }).append(svg); document.body.append(host);   // a shadow root: the page's CSS (canvas styles) must not reach the export, which carries its own attributes (B17)
  try {
    const W = pptxWriter(P, fonts), R = pptxReader(svg);
    pptxConvertOne = (el, w, r, name) => { const t = el.tagName.toLowerCase(); if (t !== 'path' && t !== 'line') return ''; const m = r.toWorld(el), segs = pptxPath(el.getAttribute('d') || `M${el.getAttribute('x1')},${el.getAttribute('y1')}L${el.getAttribute('x2')},${el.getAttribute('y2')}`).map((s) => s.p ? { t: s.t, p: s.p.flatMap((v, i, a) => i % 2 ? [] : r.pt(m, v, a[i + 1])) } : s); const f = r.paint(el, 'fill'), l = r.stroke(el); return f || l ? w.path(name, segs, f, l) : ''; };
    const pics = await pptxSymbolPictures(svg, R), media = [];
    for (const p of pics.values()) {
      const i = media.length / 2 + 1;
      media.push(['image' + i + '.png', p.png, 'image/png'], ['image' + i + '.svg', p.svg, 'image/svg+xml']);
      p.png_id = 'rIdM' + (media.length - 1); p.svg_id = 'rIdM' + media.length;
    }
    return { cx: P.cx, cy: P.cy, shapes: pptxConvert(svg, W, R, pics), media, title: pptxTitle() };
  } finally { host.remove(); }
}
function pptxTitle() { try { const d = designs.find((x) => x.id === activeDesignId); return (d?.name || '').trim() || 'ArchFlow'; } catch (e) { return 'ArchFlow'; } }
async function buildPptx() {
  const fonts = pptxFonts(), content = await pptxContent(fonts);
  return pptxZip(pptxPackage(content, fonts), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
}
/* AX7d: PowerPoint is offered for architecture designs only (function / power; user 2026-12-12 「只做架構圖」): the
 * option is hidden for flow, sequence and other designs, and a remembered choice falls back to PNG. The file is named
 * like the images (project - design, engine L562). */
function syncPptxOption() {
  const sel = document.getElementById('exportFormat'), opt = sel?.querySelector('option[value="pptx"]'); if (!opt) return;
  const ok = blockDesign(); opt.hidden = opt.disabled = !ok;
  if (!ok && sel.value === 'pptx') { sel.value = 'png'; sel.dispatchEvent(new Event('change')); }
}
document.getElementById('exportBtn')?.addEventListener('click', syncPptxOption, true);
window.afPptx = { build: buildPptx, content: () => pptxContent(pptxFonts()) };
