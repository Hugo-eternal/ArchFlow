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
const pptxEsc = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
/** The fonts written into the theme and every text run: { latin, ea }. AX7d reads 版面與字體. */
function pptxFonts() { return { latin: 'Noto Sans', ea: 'Noto Sans TC' }; }
function pptxTheme(f) {
  const clr = (n, v) => `<a:${n}><a:srgbClr val="${v}"/></a:${n}>`, fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const font = `<a:latin typeface="${pptxEsc(f.latin)}"/><a:ea typeface="${pptxEsc(f.ea)}"/><a:cs typeface=""/>`;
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
/** The slide: its size and shapes. AX7a: an empty 16:9 slide; AX7b fills it from the design. */
function pptxContent() { return { cx: PPTX_W, cy: PPTX_H, shapes: [], media: [], title: pptxTitle() }; }
function pptxTitle() { try { const d = designs.find((x) => x.id === activeDesignId); return (d?.name || '').trim() || 'ArchFlow'; } catch (e) { return 'ArchFlow'; } }
async function buildPptx() {
  const fonts = pptxFonts(), content = pptxContent(fonts);
  return pptxZip(pptxPackage(content, fonts), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
}
window.afPptx = { build: buildPptx };
