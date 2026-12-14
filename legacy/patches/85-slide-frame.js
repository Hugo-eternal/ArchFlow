/**
 * @patch SF1
 * @title 投影片框：畫布上顯示實際簡報頁面的範圍（16:9、4:3、A4、自訂），實際大小（1 px＝1 pt）或隨內容貼合；匯出可直接選「投影片框」
 * @layer engine
 */
// A dashed rectangle on the canvas showing exactly what lands on one slide. It is not a block: it cannot be
// selected and lets every click through. Its size comes from the export itself: after each change (debounced,
// not while dragging) the diagram is exported once and placed on the slide page the same way the export dialog
// does it (pageExportDocument, L441: 3% margin, centred, at most 3x). So the frame always equals the exported
// image, legend and heading included. The label gives the slide size and the smallest text in pt on the real
// slide (PowerPoint 16:9 = 33.867 x 19.05 cm). Saved per design as model.afSlide = {on, ratio, w, h} (cm);
// changing it is one undo step. Single slide only (user decision 2026-12-02).
const SLIDE_RATIOS = [
  ['16:9', 33.867, 19.05, '16:9 寬螢幕', '16:9 widescreen'],
  ['16:9c', 29.21, 11.05, '16:9 內容區（標題與內容版面）', '16:9 content area (Title and Content)'], // SF7: what a picture gets under a slide title
  ['4:3', 25.4, 19.05, '4:3 標準', '4:3 standard'],
  ['a4', 29.7, 21, 'A4 橫向', 'A4 landscape'],
  ['a4p', 21, 29.7, 'A4 直向', 'A4 portrait'],
  ['custom', 0, 0, '自訂', 'Custom']
];
const SLIDE_LONG = 2560, CM_PT = 72 / 2.54, SLIDE_MIN = 5, SLIDE_MAX = 200;
const slideCm = v => { const n = Math.round(Number(v) * 100) / 100; return Number.isFinite(n) && n >= SLIDE_MIN && n <= SLIDE_MAX ? n : null; };
function slideConf() {
  const s = model.afSlide || {}, r = SLIDE_RATIOS.find(x => x[0] === s.ratio) || SLIDE_RATIOS[0];
  const w = r[0] === 'custom' ? slideCm(s.w) || 33.87 : r[1], h = r[0] === 'custom' ? slideCm(s.h) || 19.05 : r[2];
  return { on: !!s.on && blockDesign(), ratio: r[0], name: tr(r[3], r[4]), w, h, fit: s.fit === true, x: Number.isFinite(s.x) ? s.x : null, y: Number.isFinite(s.y) ? s.y : null };
}
/** Export page for the frame, as the export dialog's "W x H" value: long side 2560 px. */
function slidePage(c = slideConf()) { const k = SLIDE_LONG / Math.max(c.w, c.h); return [Math.round(c.w * k), Math.round(c.h * k)]; }
const fmtCm = v => String(Math.round(v * 100) / 100);
function slideSizeText(c = slideConf()) { return fmtCm(c.w) + ' × ' + fmtCm(c.h) + ' cm'; }
/** SF4 (user decision 2026-12-02): the frame has a fixed size, 1 diagram px = 1 pt on the slide (16:9 = 960 x 540 px),
 *  so the canvas shows the real text size. Content that fits is exported 1:1 (no extra page margin: the export already
 *  pads the drawing); content larger than the frame is shrunk to fit as before and the frame says by how much.
 *  { fit: true } keeps the SF1 behaviour (the frame follows the content, 3% margin, at most 3x).
 *  Returns the export scale s (page px per diagram px), the frame's scale s0 and the shrink factor over (1 = fits). */
function slideScale(c, w, h, W, H) {
  if (c.fit) { const m = Math.round(Math.min(W, H) * .03); return { s: Math.min((W - m * 2) / w, (H - m * 2) / h, 3), s0: 0, over: 1 }; }
  const s0 = W / (c.w * CM_PT), s = Math.min(s0, W / w, H / h); return { s, s0, over: s / s0 };
}
/** SF11: for pageExportDocument (L441), the "Slide frame" page at actual size is exactly the frame (1 px = 1 pt, nothing
 *  outside it); null for any other page or in fit mode. */
function slidePageRect(W, H) { const o = document.getElementById('v2fSlideOpt'), c = slideConf(); if (!o || !o.selected || !c.on || c.fit) return null; const r = slideRect(c); return r ? { x: r.x, y: r.y, s: W / r.w } : null; }
const slideGrid = () => model.afGrid?.enabled ? Number(model.afGrid.size) || 10 : 10;
/** SF10 (user 2026-12-03): at actual size the frame stays where it is put (afSlide.x / y, diagram px), like a page on
 *  the canvas: moving blocks does not move it. The first time (or after 置中到內容) it is centred on the content.
 *  over = how much the content would have to shrink to fit the frame (1 = it fits); outside = blocks not wholly inside. */
function slideCentre(c = slideConf()) {
  const root = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml').documentElement, [x, y, w, h] = root.getAttribute('viewBox').split(/\s+/).map(Number), g = slideGrid();
  return { x: Math.round((x + w / 2 - c.w * CM_PT / 2) / g) * g, y: Math.round((y + h / 2 - c.h * CM_PT / 2) / g) * g };
}
function slideOutside(f) { return model.nodes.filter(n => { const s = size(n); return n.x < f.x - .5 || n.y < f.y - .5 || n.x + s.w > f.x + f.w + .5 || n.y + s.h > f.y + f.h + .5; }).length; }
/** The frame in diagram coordinates: the exported viewBox placed on the page exactly like pageExportDocument. */
function slideRect(c = slideConf()) {
  if (!model.nodes.length && !model.texts?.length) return null;
  const root = new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml').documentElement, vb = root.getAttribute('viewBox').split(/\s+/).map(Number);
  const [x, y, w, h] = vb, [W, H] = slidePage(c); if (!(w > 0 && h > 0)) return null;
  if (!c.fit) { const FW = c.w * CM_PT, FH = c.h * CM_PT, at = c.x !== null && c.y !== null ? { x: c.x, y: c.y } : slideCentre(c), f = { x: at.x, y: at.y, w: FW, h: FH };
    // SF13: the export pads the drawing by 48 px (baseSvgExport), which the frame crops away; fit is judged on the drawing itself with a 16 px margin
    const cw = Math.max(1, w - 2 * 48 + 2 * 16), ch = Math.max(1, h - 2 * 48 + 2 * 16);
    return { ...f, scale: W / FW, over: Math.min(1, FW / cw, FH / ch), outside: slideOutside(f), placed: c.x !== null, root }; }
  const { s, s0, over } = slideScale(c, w, h, W, H), f = s0 || s; // fixed: the frame stays W/s0 wide even when the content overflows
  return { x: x + w / 2 - W / f / 2, y: y + h / 2 - H / f / 2, w: W / f, h: H / f, scale: s, over, root };
}
/** SF3: every text the export draws (block names, function names, values and their labels, pin and wire names, frame
 *  names, LCD module text, heading), as { px, text } in diagram px. The export has no classes for most of them, so
 *  the size is read from the nearest font-size (attribute or inline style). */
function slideTexts(root) {
  const out = []; for (const t of root.querySelectorAll('text')) { const s = (t.textContent || '').trim(); if (!s) continue;
    let px = 0; for (let e = t; e && e.getAttribute && !px; e = e.parentElement) { const a = e.getAttribute('font-size') || (/font-size:\s*([\d.]+)/.exec(e.getAttribute('style') || '') || [])[1]; px = parseFloat(a) || 0; }
    if (px > 0) out.push({ px, text: s.slice(0, 24) }); }
  return out;
}
/** SF3 thresholds on the real slide: body text 12 pt (below 10.5 pt is too small), block names 16 pt. */
const SLIDE_BODY = 12, SLIDE_FLOOR = 10.5, SLIDE_TITLE = 16;
/** Smallest text and smallest block name on the real slide, in pt; k = pt per diagram px. */
function slideTextPt(root, k) {
  const all = slideTexts(root); if (!all.length || !model.nodes.length) return null; const t = diagramTheme();
  const min = all.reduce((a, b) => b.px < a.px ? b : a), title = Math.min(...model.nodes.filter(n => !n.afSym).map(n => blockColors(n).titleSize || t.title), Infinity);
  const r = { min: min.px * k, text: min.text, title: Number.isFinite(title) ? title * k : null };
  r.warn = r.min < SLIDE_FLOOR || (r.title !== null && r.title < SLIDE_TITLE); r.advise = r.min < SLIDE_BODY; return r;
}
/** The frame's numbers: pt per diagram px from the slide's real width. */
function slideMinPt(rect, c = slideConf(), root) {
  if (!rect || !model.nodes.length) return null; const k = c.w * CM_PT * rect.scale / slidePage(c)[0]; // pt per diagram px as exported
  return slideTextPt(root || new DOMParser().parseFromString(exportSvgDocument(false).source, 'image/svg+xml').documentElement, k);
}
/** Text for the frame tag and the export dialog. */
function slidePtText(pt) {
  if (!pt) return ''; const q = '「' + pt.text + '」';
  return tr('最小字約 ', 'smallest text ≈ ') + pt.min.toFixed(1) + ' pt' + tr(q, ' ("' + pt.text + '")') + (pt.title !== null ? tr(' · 方塊名稱 ', ' · block names ') + pt.title.toFixed(1) + ' pt' : '') +
    (pt.advise || pt.warn ? tr('（建議 ≥ 12／16 pt）', ' (advised ≥ 12 / 16 pt)') : '');
}
let slideTimer = 0, slideLast = null, slideMemo = null;
/** CR5: the frame is measured from a full export (about 224 ms for 100 blocks) after every render; when the drawing, the
 *  language and the fonts are the same as last time, the last measurement is used again. */
const slideSig = () => JSON.stringify(model) + '|' + document.documentElement.lang + '|' + (document.fonts?.status || '');
function slideEl() { const w = document.getElementById('world'); if (!w) return null; let el = document.getElementById('v2fSlide');
  if (!el) { el = document.createElement('div'); el.id = 'v2fSlide'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<span class="v2f-slide-tag"></span>'; el.firstChild.addEventListener('pointerdown', slideDragStart); }
  if (el.parentElement !== w) w.prepend(el); return el; }
function scaleSlideTag() { const el = document.getElementById('v2fSlide'); if (!el) return; const z = camera.z || 1; el.style.borderWidth = (1.5 / z) + 'px'; el.querySelector('.v2f-slide-tag').style.transform = 'scale(' + (1 / z) + ')'; } /* same size on screen at any zoom */
function drawSlide() {
  slideTimer = 0; const c = slideConf(); let rect = null, pt = null; const sig = c.on ? slideSig() : null, memo = c.on && slideMemo?.sig === sig;
  if (memo) ({ rect, pt } = slideMemo); else if (c.on) try { rect = slideRect(c); } catch (e) { rect = null; }
  const old = document.getElementById('v2fSlide'); if (!rect) { old?.remove(); slideMask(null); slideLast = null; slideMemo = null; return null; }
  const el = slideEl(); Object.assign(el.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' });
  if (!memo) pt = slideMinPt(rect, c, rect.root); const warn = !!pt && pt.warn, tag = el.querySelector('.v2f-slide-tag');
  if (!c.fit && !rect.placed && model.afSlide) { model.afSlide.x = rect.x; model.afSlide.y = rect.y; slideKeepPlace(rect.x, rect.y); rect = { ...rect, placed: true }; } // SF10: placed once, then it stays
  if (!memo) slideMemo = { sig: slideSig(), rect: { ...rect, root: undefined }, pt };
  const over = c.fit ? (rect.over < .999 ? tr('內容超出框，匯出縮為 ', 'content overflows: exported at ') + Math.round(rect.over * 100) + '% · ' : '')
    : (rect.outside ? tr(`框外有 ${rect.outside} 個方塊（不會匯出）`, `${rect.outside} block(s) outside (not exported)`) + ' · ' : '') + (rect.over < .999 ? tr('內容比框大，需縮小到 ', 'content larger than the slide: needs ') + Math.round(rect.over * 100) + '% · ' : '');
  tag.textContent = c.name + ' · ' + slideSizeText(c) + ' · ' + over + (pt ? slidePtText(pt) : '');
  el.classList.toggle('warn', warn || rect.over < .999 || !!rect.outside); el.classList.toggle('fixed', !c.fit); scaleSlideTag(); slideMask(c.fit ? null : rect);
  slideLast = { ...rect, root: undefined, fit: c.fit, pt: pt && pt.min, ptText: pt && pt.text, titlePt: pt && pt.title, ratio: c.ratio, page: slidePage(c) }; return slideLast;
}
/** CR4: a frame placed by drawing (an old file or a template with the frame on but no position) is written into the
 *  newest undo state too, without a new undo step: the autosave sees it, and undoing an edit does not move the frame. */
function slideKeepPlace(x, y) { try { const top = past.at(-1); if (!top) return; const t = JSON.parse(top), s = t.afSlide;
  if (!s || !s.on || s.fit || Number.isFinite(s.x) || s.ratio !== model.afSlide.ratio) return; s.x = x; s.y = y; past[past.length - 1] = JSON.stringify(t); } catch (e) {} }
/** SF10: drag the frame by its label (snaps to the grid, one undo step; Esc cancels). */
let slideDrag = null;
function slideDragStart(ev) {
  const c = slideConf(), el = document.getElementById('v2fSlide'); if (!c.on || c.fit || !el || ev.button !== 0) return;
  ev.preventDefault(); ev.stopPropagation(); const L = slideLast; if (!L) return;
  slideDrag = { x0: ev.clientX, y0: ev.clientY, fx: L.x, fy: L.y, x: L.x, y: L.y };
  const g = slideGrid(), move = e => { const z = camera.z || 1; slideDrag.x = Math.round((slideDrag.fx + (e.clientX - slideDrag.x0) / z) / g) * g; slideDrag.y = Math.round((slideDrag.fy + (e.clientY - slideDrag.y0) / z) / g) * g; el.style.left = slideDrag.x + 'px'; el.style.top = slideDrag.y + 'px'; };
  const end = commitIt => { window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('keydown', key, true);
    const d = slideDrag; slideDrag = null; if (commitIt && (d.x !== d.fx || d.y !== d.fy)) { setSlide({ x: d.x, y: d.y }); notify(tr('已移動投影片框（可復原）。', 'Slide frame moved (undo available).')); } else drawSlide(); };
  const up = () => end(true), key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } };
  window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); window.addEventListener('keydown', key, true);
}
function slideToContent() { const c = slideConf(); if (!c.on || c.fit) return; const at = slideCentre(c); if (at.x === c.x && at.y === c.y) { notify(tr('投影片框已經在內容中央。', 'The slide frame is already centred on the content.')); return; } setSlide(at); notify(tr('投影片框已置中到內容（可復原）。', 'Slide frame centred on the content (undo available).')); }
/** SF12: at actual size the canvas outside the frame is faded (above the blocks, never catching a click) — it is not
 *  exported. */
function slideMask(r) { const w = document.getElementById('world'); let m = document.getElementById('v2fSlideMask'); if (!r || !w) { m?.remove(); return; }
  if (!m) { m = document.createElement('div'); m.id = 'v2fSlideMask'; m.setAttribute('aria-hidden', 'true'); } if (m.parentElement !== w || m !== w.lastElementChild) w.append(m);
  Object.assign(m.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); }
/** SF12: opening a project or switching designs with the frame on puts the view on the frame. */
let slideSeen = null;
function slideFocus() { const key = [typeof designs !== 'undefined' ? designs : null, typeof currentDesign === 'function' ? currentDesign()?.id : null];
  if (slideSeen && slideSeen[0] === key[0] && slideSeen[1] === key[1]) return; const first = !slideSeen; slideSeen = key; const c = slideConf();
  if (first || !c.on || c.fit) return; setTimeout(() => { if (drawSlide() && typeof fit === 'function') fit(); }, 0); }
function queueSlide() { if (slideTimer) clearTimeout(slideTimer); if (!slideConf().on) { drawSlide(); return; }
  slideTimer = setTimeout(function again() { if (typeof drag !== 'undefined' && drag) { slideTimer = setTimeout(again, 250); return; } drawSlide(); }, 250); }
/* AQ37: the view before the frame was turned on (see the end of setSlide) */
let slideCamKeep = null;
const slideCam = () => ({ x: camera.x, y: camera.y, z: camera.z });
const slideCamSame = (a, b) => Math.abs(a.x - b.x) < .5 && Math.abs(a.y - b.y) < .5 && Math.abs(a.z - b.z) < 1e-4;
function setSlide(patch) {
  if (!blockDesign()) return; const next = { ...slideConf(), ...(model.afSlide || {}), ...patch }, out = { on: !!next.on, ratio: SLIDE_RATIOS.some(r => r[0] === next.ratio) ? next.ratio : '16:9' };
  if (next.fit === true) out.fit = true; // SF4: absent = fixed size
  if (!out.fit && Number.isFinite(next.x) && Number.isFinite(next.y) && next.ratio === (model.afSlide?.ratio ?? next.ratio)) { out.x = next.x; out.y = next.y; } // SF10 (a new size is centred again)
  if (out.ratio === 'custom') { out.w = slideCm(next.w) || 33.87; out.h = slideCm(next.h) || 19.05; }
  if (out.on && !out.fit && !Number.isFinite(out.x) && (model.nodes.length || model.texts?.length)) { const keep = model.afSlide; model.afSlide = out; try { Object.assign(out, slideCentre(slideConf())); } catch (e) {} model.afSlide = keep; } // SF10: placed in the same undo step
  if (JSON.stringify(out) === JSON.stringify(model.afSlide || { on: false, ratio: '16:9' })) return;
  const was = slideConf().on, cam = slideCam(); model.afSlide = out; commit(); slideRow(true); drawSlide();
  if (out.on && slideLast && typeof fit === 'function') { /* show the whole frame when it appears or changes shape, unless it is already in view */
    const v = document.getElementById('view'), z = camera.z, L = slideLast, inView = L.x * z + camera.x >= 0 && (L.y - 30) * z + camera.y >= 0 && (L.x + L.w) * z + camera.x <= v.clientWidth && (L.y + L.h) * z + camera.y <= v.clientHeight;
    if (!was || !inView) { fit(); slideCamKeep = { before: was && slideCamKeep ? slideCamKeep.before : cam, after: slideCam() }; } }
  // AQ37: turning the frame off puts back the view it had before the frame was turned on (79 % stayed 76 % and the drawing
  // had moved), unless the view was moved in between
  if (was && !out.on && slideCamKeep) { const k = slideCamKeep; slideCamKeep = null; if (slideCamSame(slideCam(), k.after)) { Object.assign(camera, k.before); applyCamera(); } }
}
afRenderLayers[afRenderLayers.length] = function slideFrameLayer(next, ...a) { const r = next(...a); queueSlide(); slideRow(); slideFocus(); return r; };
afValidatePost[afValidatePost.length] = function slideFrameStep(__r, raw) { const c = __r, s = raw && raw.afSlide;
  if (s && typeof s === 'object' && SLIDE_RATIOS.some(r => r[0] === s.ratio)) { const o = { on: s.on === true, ratio: s.ratio }; if (s.ratio === 'custom') { o.w = slideCm(s.w) || 33.87; o.h = slideCm(s.h) || 19.05; } if (s.fit === true) o.fit = true; else if (Number.isFinite(s.x) && Number.isFinite(s.y)) { o.x = Math.round(s.x); o.y = Math.round(s.y); } c.afSlide = o; }
  return c; };
{ const w = document.getElementById('world'); if (w) new MutationObserver(scaleSlideTag).observe(w, { attributes: true, attributeFilter: ['style'] }); }

/* panel: with nothing selected, after "Wire colours" */
function slideRow(force) {
  const insp = document.getElementById('inspector'); if (!insp) return;
  const show = blockDesign() && !selection && !window.afFrames?.selected?.() && !(window.afMulti?.size() > 1);
  let row = document.getElementById('v2fSlideRow'); if (!show) { row?.remove(); return; }
  const c = slideConf(), sig = JSON.stringify([model.afSlide || null, document.documentElement.lang]);
  if (!force && row && row.dataset.sig === sig && row.isConnected) return;
  if (row && row.contains(document.activeElement) && !force) return;
  row?.remove(); row = document.createElement('section'); row.id = 'v2fSlideRow'; row.className = 'v2f-slide-row'; row.dataset.sig = sig;
  const head = document.createElement('label'); head.className = 'v2f-slide-head';
  const title = document.createElement('span'); title.className = 'section-title'; title.textContent = tr('投影片框', 'Slide frame');
  const on = document.createElement('input'); on.type = 'checkbox'; on.id = 'v2fSlideOn'; on.checked = c.on; on.setAttribute('aria-label', tr('在畫布顯示投影片框', 'Show the slide frame on the canvas'));
  on.addEventListener('change', () => setSlide({ on: on.checked })); head.append(title, on); row.append(head);
  const sel = document.createElement('select'); sel.id = 'v2fSlideRatio'; sel.setAttribute('aria-label', tr('投影片比例', 'Slide size'));
  for (const [k, w, h, z, en] of SLIDE_RATIOS) { const o = document.createElement('option'); o.value = k; o.textContent = tr(z, en) + (w ? ' · ' + fmtCm(w) + ' × ' + fmtCm(h) + ' cm' : ''); sel.append(o); }
  sel.value = c.ratio; sel.addEventListener('change', () => setSlide({ on: true, ratio: sel.value }));
  if (c.on) row.append(sel);
  if (c.on) { const seg = document.createElement('div'); seg.className = 'af24-seg v2f-slide-mode'; seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', tr('投影片框大小', 'Slide frame size'));
    for (const [fit, zh, en, tz, te] of [[false, '實際大小', 'Actual size', '1 px＝投影片上 1 pt：畫布上的字級就是簡報上的字級', '1 px = 1 pt on the slide: text on the canvas is its size in the presentation'], [true, '貼合內容', 'Fit content', '框跟著內容縮放（V2.15.0 的方式）', 'The frame follows the content (as in V2.15.0)']]) {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = tr(zh, en); b.title = tr(tz, te); b.setAttribute('aria-checked', String(c.fit === fit));
      b.addEventListener('click', () => { if (c.fit !== fit) setSlide({ on: true, fit }); }); seg.append(b); }
    row.append(seg); }
  if (c.on && c.ratio === 'custom') {
    const box = document.createElement('div'); box.className = 'v2f-slide-custom';
    const num = (key, label) => { const i = document.createElement('input'); i.type = 'number'; i.min = SLIDE_MIN; i.max = SLIDE_MAX; i.step = '0.01'; i.value = fmtCm(c[key]); i.id = 'v2fSlide' + key.toUpperCase(); i.setAttribute('aria-label', label);
      i.addEventListener('change', () => { const v = slideCm(i.value); if (v === null) { i.value = fmtCm(slideConf()[key]); notify(tr(`請輸入 ${SLIDE_MIN}–${SLIDE_MAX} cm`, `Enter ${SLIDE_MIN}–${SLIDE_MAX} cm`)); return; } setSlide({ on: true, ratio: 'custom', w: slideConf().w, h: slideConf().h, [key]: v }); }); return i; };
    const x = document.createElement('span'); x.textContent = '×'; const u = document.createElement('span'); u.textContent = 'cm';
    box.append(num('w', tr('寬度（cm）', 'Width (cm)')), x, num('h', tr('高度（cm）', 'Height (cm)')), u); row.append(box);
  }
  const hint = document.createElement('p'); hint.className = 'v2f-hint';
  hint.textContent = c.on ? (c.fit ? tr('框隨內容貼合；匯出頁面選「投影片框」', 'The frame fits the content; export with the "Slide frame" page')
    : tr('1 px＝1 pt；拖曳標籤移動，只匯出框內', '1 px = 1 pt; drag the label to move it; only the inside is exported'))
    : tr('顯示投影片範圍與實際字級（pt）', 'Shows the slide area and real text size (pt)');
  row.append(hint);
  if (c.on && !c.fit) { const b = document.createElement('button'); b.type = 'button'; b.id = 'v2fSlideCentre'; b.className = 'v2f-slide-act'; b.textContent = tr('框置中到內容', 'Centre the frame on the content');
    b.title = tr('也可以拖曳框上方的標籤移動框', 'You can also drag the label above the frame'); b.addEventListener('click', slideToContent); row.append(b); } // SF10
  if (c.on && !c.fit) { const b = document.createElement('button'); b.type = 'button'; b.id = 'v2fSlideFix'; b.className = 'v2f-slide-act'; b.textContent = tr('調到投影片可讀', 'Make it readable on the slide');
    b.title = tr('先緊湊化方塊並縮小間距；仍小於 12 pt 時放大文字（放得下才保留）。一個復原步驟。', 'Compacts the blocks and the spacing; if text is still under 12 pt, enlarges it when it still fits. One undo step.');
    b.addEventListener('click', () => slideFix()); row.append(b); } // SF5
  if (c.on) { const b = document.createElement('button'); b.type = 'button'; b.id = 'v2fSlideArrange'; b.className = 'v2f-slide-act'; b.textContent = tr('縮小方塊間距', 'Close up the spacing');
    b.title = tr('方塊順序與連線不變，只把方塊之間的空白縮到線名需要的寬度（可復原）', 'Keeps the order of the blocks and their wires; shrinks the blank between them to what the wire names need (undo available)');
    b.addEventListener('click', () => window.afArrange?.compact()); row.append(b); } // SF9
  const after = document.getElementById('v2fKindColors') || document.getElementById('v2fViewRow');
  if (after && after.parentElement === insp) after.after(row); else insp.prepend(row);
}
{ const insp = document.getElementById('inspector'); if (insp) new MutationObserver(() => slideRow()).observe(insp, { childList: true }); }

/* export dialog: a "Slide frame" page option, chosen by default while the frame is on */
function syncSlideExport(pick) {
  const page = document.getElementById('exportPage'); if (!page) return null; let o = document.getElementById('v2fSlideOpt'); const c = slideConf();
  if (!c.on) { if (o) { const was = o.selected; o.remove(); if (was) page.value = '2560x1440'; } return null; }
  if (!o) { o = document.createElement('option'); o.id = 'v2fSlideOpt'; page.prepend(o); }
  const [W, H] = slidePage(c); o.value = W + 'x' + H; o.textContent = tr('投影片框 · ', 'Slide frame · ') + c.name + ' · ' + W + ' × ' + H;
  if (pick) o.selected = true; return o;
}
/** Size of the chosen export page on a real slide, in pt, when the "Slide frame" page is chosen (used by slideInfo, L10418). */
function slideExportPt() { const o = document.getElementById('v2fSlideOpt'); if (!o || !o.selected) return null; const c = slideConf(); return { w: c.w * CM_PT, h: c.h * CM_PT, name: c.name }; }
document.getElementById('exportBtn')?.addEventListener('click', () => syncSlideExport(true), true);

{ const css = document.createElement('style'); css.textContent =
  '#v2fSlide{position:absolute;box-sizing:border-box;border:1.5px dashed #5B7FA6;border-radius:2px;pointer-events:none;z-index:0;background:rgba(91,127,166,.035)}' +
  '#v2fSlide.warn{border-color:#B5651D}' +
  '#v2fSlide .v2f-slide-tag{position:absolute;left:-1px;bottom:100%;transform-origin:0 100%;white-space:nowrap;font:600 11.5px/1 var(--af-ui,system-ui,sans-serif);color:#fff;background:#5B7FA6;padding:4px 7px;border-radius:4px 4px 0 0}' +
  '#v2fSlide.warn .v2f-slide-tag{background:#B5651D}' +
  '#v2fSlide.fixed .v2f-slide-tag{pointer-events:auto;cursor:move;touch-action:none}' +
  '#v2fSlideMask{position:absolute;pointer-events:none;z-index:15;box-shadow:0 0 0 100000px rgba(238,242,246,.62)}' +
  '#v2fSlide.fixed{z-index:16;background:none}' +
  '.v2f-slide-row{margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid var(--line,#E3E7EB);display:flex;flex-direction:column;gap:8px}' +
  '.v2f-slide-head{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer}#inspector .v2f-slide-head .section-title{margin:0!important;border:0!important;padding:0!important}' +
  '#inspector .v2f-slide-head input{width:18px!important;height:18px!important;margin:0!important;flex:none;accent-color:#2B5C8A}' +
  '#inspector .v2f-slide-row select{width:100%}' +
  '.v2f-slide-custom{display:flex;align-items:center;gap:6px;font-size:12px;color:#4A5B6E}#inspector .v2f-slide-custom input{width:84px!important;flex:none}' +
  '.v2f-slide-row .v2f-hint{margin:0}#inspector .v2f-slide-mode{display:grid;grid-template-columns:1fr 1fr}#inspector .v2f-slide-act{align-self:flex-start}';
  document.head.append(css); }
/** SF5: one click towards a readable slide, as one undo step. 1) blocks compacted (afCompact) and the blank between them
 *  closed up (SF9) when the content overflows the frame; 2) when the smallest text is still under 12 pt and the content
 *  fits, all text is enlarged towards 12 pt (afScaleText, at most 1.5x), blocks compacted again — and that step is
 *  dropped if the content would then overflow. The default type sizes do not change (1 px = 1 pt already gives 13 pt). */
function slideFix() {
  const c = slideConf(); if (!c.on || !model.nodes.length) return null;
  const a = drawSlide(); if (!a) return null; const ptBefore = a.pt, overBefore = a.over;
  const quiet = fn => { const n0 = window.notify; window.notify = () => {}; try { return fn(); } finally { window.notify = n0; } };
  let r = a; const before = JSON.stringify(model), top = past.at(-1);
  // CR1: one undo step through batch() (O5, L288): the steps' commit() calls are deferred, so the history is not
  // counted by length (it stays at 80 once full, which made a change read as "already readable" and left several steps)
  batch(() => {
    if (r.over < .999 || r.outside) { quiet(() => { window.afCompact?.(model.nodes); window.afBlocks?.repitch(model.nodes, true); window.afArrange?.compact(); }); r = drawSlide() || r; } // BD3: ports by content too
    if (!c.fit && r.outside && r.over >= .999) { const at = slideCentre(c); model.afSlide = { ...model.afSlide, ...at }; r = drawSlide() || r; } // SF10: then the frame goes over the content
    if (r.over >= .999 && Number.isFinite(r.pt) && r.pt < SLIDE_BODY) { // CR3: no text at all (pt null) → nothing to enlarge
      const keep = JSON.stringify(model), f = Math.min(1.5, SLIDE_BODY / r.pt);
      quiet(() => { window.afScaleText?.(f); window.afCompact?.(model.nodes); window.afArrange?.compact(); }); const b = drawSlide();
      if (b && b.over >= .999 && !b.outside) r = b; else { model = JSON.parse(keep); render(); r = drawSlide() || r; }
    }
  }, 'none');
  if (JSON.stringify(model) === before) { notify(tr('已經是投影片上可讀的大小。', 'Already readable on the slide.')); return r; }
  commit(); if (past.at(-1) === top) return null; // refused: the engine restored the drawing and said why
  const pct = v => Math.round(v * 100) + '%', pt = v => Number.isFinite(v) ? v.toFixed(1) : '—';
  notify(tr(`投影片可讀：最小字 ${pt(ptBefore)} → ${pt(r.pt)} pt，匯出 ${pct(overBefore)} → ${pct(r.over)}` + (r.over < .999 || r.outside ? '；仍超出框，可縮短名稱或拆成兩張圖' : '') + '（可復原）。',
    `Slide-readable: smallest text ${pt(ptBefore)} → ${pt(r.pt)} pt, export ${pct(overBefore)} → ${pct(r.over)}` + (r.over < .999 || r.outside ? '; still too large: shorten names or split the drawing' : '') + ' (undo available).'));
  slideRow(true); if (typeof fit === 'function') fit(); return r; // show the whole frame
}
window.afSlide = { conf: slideConf, set: setSlide, draw: drawSlide, rect: () => slideLast, page: slidePage, exportPt: slideExportPt, syncExport: syncSlideExport, textPt: slideTextPt, ptText: slidePtText, pageRect: slidePageRect, fix: slideFix, centre: slideToContent };
