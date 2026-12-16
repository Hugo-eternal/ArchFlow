/**
 * @patch LM1
 * @title LCD 模組（常用方塊）：面板外框、有效區與對角尺寸、可編輯名稱與副標題、尺寸、直式／橫式、R 旋轉、等比例縮放；存檔 afLcd
 * @layer engine
 */
// docs/lcd-module.md. The whole module is ONE library part (n.afSym='lcd', registry entry blk_lcd): the engine's parts
// code (L3883 onward) hands it to window.afLcd at the same points as a connector (window.afConn): shape on insert,
// decorate on render, panel in the inspector, rotate for R, layout after a grid change. It is drawn as one .af24-glyph
// SVG (texts included, with their own font), so exports copy it like any symbol.
// n.afLcd = {inch, name, nameAuto, sub, orient:'v'|'h', side:'l'|'t'|'r'|'b', aa, scale}
//   scale (0.5–3, user request 2026-12-02): drawn size relative to the size from the inches; the corner handle or the
//   panel's 比例 changes it, keeping the proportions (frame, glass edge, text all scale together).
//   side: the glass edge (non-display border) where the driver ICs sit (LM2 adds the ICs); R turns the module
//   clockwise: the orientation flips and the glass edge moves to the next side, the text stays upright.
// LM2–LM5 add ICs, FPCs, connectors (the node's ports) and the backlight; geometry already leaves room (lcdGeom pad).
// Extension points for the later LM items (each in its own patch file, registered at load):
//   lcdCleanSteps   (raw, out)        add their saved fields to a cleaned afLcd (raw = the saved object or {})
//   lcdGeomSteps    (n, z)            add room outside the glass (z.pad) and their own layout (panel-relative)
//   lcdLayoutSteps  (n, z, d, pool) → ports   their ports, taking the old ones (same ids, so wires stay) out of pool;
//                   d: the diagram holding n and its wires. Wires on old ports nobody took are removed.
//   lcdDrawSteps    (n, z, ctx) → {under, over}   SVG strings below / above the glass
//   lcdPanelSteps   (n, body)         inspector sections; lcdValidateSteps (n, raw node) restore port fields on open
const lcdCleanSteps = [], lcdGeomSteps = [], lcdLayoutSteps = [], lcdDrawSteps = [], lcdPanelSteps = [], lcdValidateSteps = [];
const LCD_SIZES = [7, 10.25, 12.3, 12.9, 14.6, 15.6];
const LCD_SIDES = ['l', 't', 'r', 'b'];
const lcdFmt = v => String(+(+v).toFixed(2));
const lcdAutoName = a => lcdFmt(a.inch) + ' inch Display';
const lcdName = a => (a.nameAuto || !String(a.name || '').trim()) ? lcdAutoName(a) : String(a.name).trim();
const LCD_SCALE = [0.5, 3];
const lcdScale = v => Math.round(Math.max(LCD_SCALE[0], Math.min(LCD_SCALE[1], Number(v) || 1)) * 100) / 100;
function lcdDefaults() { return lcdClean({}); }
function lcdClean(a) {
  if (!a || typeof a !== 'object') return null;
  const inch = Math.round(Math.max(3, Math.min(40, Number(a.inch) || 12.9)) * 100) / 100;
  const name = typeof a.name === 'string' ? a.name.slice(0, 60) : '';
  const out = { inch, name, nameAuto: a.nameAuto === false && !!name.trim() ? false : true, sub: typeof a.sub === 'string' ? a.sub.slice(0, 60) : '',
    orient: a.orient === 'h' ? 'h' : 'v', side: LCD_SIDES.includes(a.side) ? a.side : 'l', aa: a.aa !== false, scale: lcdScale(a.scale ?? 1) };
  for (const f of lcdCleanSteps) f(a, out);
  return out;
}
const lcdGrid = g => { g = g ?? (model.afGrid?.enabled ? Number(model.afGrid.size) || 10 : 10); return Math.max(10, g); };
/** Geometry in node coordinates: the panel rectangle, the glass edge band and the active area. */
function lcdGeom(n, g) {
  const a = n.afLcd, G = lcdGrid(g), R = v => Math.max(G, Math.round(v / G) * G), k = a.scale || 1;
  const long = R((140 + a.inch * 11) * k), short = long - 2 * G * Math.round((long - long * 0.62) / (2 * G)); // long − short is an even number of cells, so a turn about the centre stays on the grid
  const pw = a.orient === 'h' ? long : short, ph = a.orient === 'h' ? short : long;
  const E = Math.max(16, Math.round(30 * k)), M = Math.max(6, Math.round(12 * k));
  // room outside the glass (FPCs, connectors…): steps add to pad and keep their layout relative to the panel's top-left
  const z = { k, G, pw, ph, E, side: a.side, pad: { l: 0, t: 0, r: 0, b: 0 } };
  for (const f of lcdGeomSteps) f(n, z);
  const pad = z.pad, panel = { x: pad.l, y: pad.t, w: pw, h: ph }, ins = { l: M, t: M, r: M, b: M }; ins[a.side] = E;
  const aa = { x: panel.x + ins.l, y: panel.y + ins.t, w: pw - ins.l - ins.r, h: ph - ins.t - ins.b };
  const edgeLine = { l: [panel.x + E - 6, panel.y + 6, panel.x + E - 6, panel.y + ph - 6], r: [panel.x + pw - E + 6, panel.y + 6, panel.x + pw - E + 6, panel.y + ph - 6],
    t: [panel.x + 6, panel.y + E - 6, panel.x + pw - 6, panel.y + E - 6], b: [panel.x + 6, panel.y + ph - E + 6, panel.x + pw - 6, panel.y + ph - E + 6] }[a.side];
  return Object.assign(z, { w: pad.l + pw + pad.r, h: pad.t + ph + pad.b, panel, aa, edgeLine });
}
/** Size, ports and names from afLcd; returns how many wires were removed with ports that no longer exist. */
function lcdLayout(n, g, d = model) {
  if (!n?.afLcd) return 0; n.afLcd = lcdClean(n.afLcd); /* settings changed in place stay consistent (e.g. one type per pin) */ const z = lcdGeom(n, g); n.w = z.w; n.h = z.h; n.partNumber = lcdName(n.afLcd); n.title = n.afLcd.sub || '';
  const pool = [...(n.ports || [])], ports = []; for (const f of lcdLayoutSteps) ports.push(...(f(n, z, d, pool) || []));
  n.ports = ports; return lcdDropWires(n, new Set(ports.map(p => p.id)), d);
}
/** Remove wires on ports of n that are not in `keep` (ids); returns the count. */
function lcdDropWires(n, keep, d = model) {
  const before = d.edges.length;
  d.edges = d.edges.filter(e => !((e.a.node === n.id && !keep.has(e.a.port)) || (e.b.node === n.id && !keep.has(e.b.port))));
  return before - d.edges.length;
}
/** Insert: the engine's Add found free space for an ordinary block; the module is larger, so look again with its own size
 *  (nearest free spot to `at`, or to where Add put it) — Add cancels an insert that would re-route existing wires. */
function lcdShape(n, item, at) {
  const c0 = at || { x: n.x + (n.w || 260) / 2, y: n.y + (n.h || 120) / 2 };
  n.afSym = 'lcd'; n.afRot = 0; n.afSize = 'M'; n.ref = ''; n.afLcd = lcdDefaults(); n.ports = [];
  for (const k of ['afRails', 'afPart', 'afConn', 'afRows', 'afMpn']) delete n[k];
  lcdLayout(n); lcdPlace(n, c0);
  queueMicrotask(() => notify(T('已加入 LCD 模組：在右側面板設定尺寸、名稱與方向；按 R 旋轉。', 'LCD module added: set its size, name and orientation in the panel; press R to turn it.'))); // after Add's own message
}
function lcdPlace(n, c0) {
  const g = typeof ggSize === 'function' ? ggSize() : 10, R = v => Math.round(v / g) * g, x0 = R(c0.x - n.w / 2), y0 = R(c0.y - n.h / 2);
  // obstacles as the engine's Add sees them (m2Safe, L1894): other nodes, wire segments and wire labels, 24 px apart
  const others = model.nodes.filter(o => o !== n).map(o => { const z = size(o); return { l: o.x, r: o.x + z.w, t: o.y, b: o.y + z.h }; });
  const segs = []; for (const e of model.edges) { let ps = []; try { ps = simplify(fullPath(e).ps); } catch { } for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], b = ps[i]; segs.push({ l: Math.min(a.x, b.x), r: Math.max(a.x, b.x), t: Math.min(a.y, b.y), b: Math.max(a.y, b.y) }); } }
  const vr = document.getElementById('view').getBoundingClientRect(), labels = [...document.querySelectorAll('#edges .netlabel')].map(el => { const b = el.getBoundingClientRect(); return { l: (b.left - vr.left - camera.x) / camera.z, r: (b.right - vr.left - camera.x) / camera.z, t: (b.top - vr.top - camera.y) / camera.z, b: (b.bottom - vr.top - camera.y) / camera.z }; });
  const texts = typeof freeTextBounds === 'function' ? freeTextBounds().map(t => ({ l: t.x, r: t.x + t.w, t: t.y, b: t.y + t.h })) : [];
  const free = () => { const p = 24, box = { l: n.x - p, r: n.x + n.w + p, t: n.y - p, b: n.y + n.h + p }, hit = b => box.l <= b.r && box.r >= b.l && box.t <= b.b && box.b >= b.t; return !others.some(hit) && !segs.some(hit) && !labels.some(hit) && !texts.some(hit); };
  const sx = Math.ceil((n.w + 40) / g) * g, sy = Math.ceil((n.h + 40) / g) * g, cands = [];
  for (let r = 0; r <= 12; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) cands.push([i, j]);
  // spots fully in view first (the library panel may cover the left part: the view's own rectangle is used), nearest first
  const vw = { l: -camera.x / camera.z, t: -camera.y / camera.z, r: (vr.width - camera.x) / camera.z, b: (vr.height - camera.y) / camera.z };
  const seen = ([i, j]) => { const x = x0 + i * sx, y = y0 + j * sy; return x >= vw.l && y >= vw.t && x + n.w <= vw.r && y + n.h <= vw.b ? 0 : 1; };
  cands.sort((a, b) => seen(a) - seen(b) || Math.hypot(a[0] * sx, a[1] * sy) - Math.hypot(b[0] * sx, b[1] * sy));
  for (const c of cands) { n.x = x0 + c[0] * sx; n.y = y0 + c[1] * sy; if (free()) { if (seen(c)) lcdReveal(n); return true; } }
  n.x = x0; n.y = y0; return false;
}
/** Pan so the module is in view (after the render that placed it). AQ35: only as far as it takes, as for a new block
 *  (AQ20, L1892); centring it moved the whole diagram out of the view. */
function lcdReveal(n) {
  requestAnimationFrame(() => {
    const v = document.getElementById('view'), W = v.clientWidth, H = v.clientHeight, m = 20, z = camera.z;
    const px = n.x * z + camera.x, py = n.y * z + camera.y, nw = n.w * z, nh = n.h * z;
    if (px < m || px + nw > W - m) camera.x += nw > W - 2 * m ? W / 2 - (px + nw / 2) : px < m ? m - px : (W - m) - (px + nw);
    if (py < m || py + nh > H - m) camera.y += nh > H - 2 * m ? H / 2 - (py + nh / 2) : py < m ? m - py : (H - m) - (py + nh);
    applyCamera();
  });
}

/* ---------- drawing: one SVG, texts included ---------- */
const lcdEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let lcdMeasure = null;
function lcdTextWidth(s, px, weight, font) { lcdMeasure = lcdMeasure || document.createElement('canvas').getContext('2d'); lcdMeasure.font = `${weight} ${px}px ${font}`; return lcdMeasure.measureText(s).width; }
function lcdGlyph(n, font) {
  const a = n.afLcd, z = lcdGeom(n), P = z.panel, A = z.aa, f = lcdEsc(font), out = [], k = z.k, sw = +Math.max(2.5, Math.min(6, 4 * k)).toFixed(2);
  const drawn = lcdDrawSteps.map(fn => fn(n, z, { font, esc: lcdEsc, fontAttr: f }) || {});
  for (const d of drawn) if (d.under) out.push(d.under);
  const text = (x, y, s, px, weight, fill, extra = '') => `<text x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" font-family="${f}" font-size="${px}" font-weight="${weight}" fill="${fill}" ${/stroke=/.test(extra) ? '' : 'stroke="none" '}text-anchor="middle" ${extra}>${lcdEsc(s)}</text>`;
  out.push(`<rect class="lcd-glass" x="${P.x + sw / 2}" y="${P.y + sw / 2}" width="${P.w - sw}" height="${P.h - sw}" rx="${+(12 * k).toFixed(1)}" fill="#ffffff" stroke="#14202C" stroke-width="${sw}"/>`);
  out.push(`<path class="lcd-edge" d="M${z.edgeLine[0]} ${z.edgeLine[1]}L${z.edgeLine[2]} ${z.edgeLine[3]}" fill="none" stroke="#9AABBD" stroke-width="1"/>`);
  const box = a.aa ? A : { x: P.x + 8, y: P.y + 8, w: P.w - 16, h: P.h - 16 };
  if (a.aa) {
    out.push(`<rect class="lcd-aa" x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}" rx="2" fill="#EEF4FA" stroke="#7F95AD" stroke-width="1"/>`);
    // diagonal from bottom-left to top-right with the size along it
    const d = 10 * k, x1 = A.x + d, y1 = A.y + A.h - d, x2 = A.x + A.w - d, y2 = A.y + d, ang = Math.atan2(y2 - y1, x2 - x1), deg = ang * 180 / Math.PI;
    const tick = (x, y) => { const c = Math.cos(ang + Math.PI / 2) * 4, s = Math.sin(ang + Math.PI / 2) * 4; return `M${+(x - c).toFixed(2)} ${+(y - s).toFixed(2)}L${+(x + c).toFixed(2)} ${+(y + s).toFixed(2)}`; };
    out.push(`<path class="lcd-diag" d="M${x1} ${y1}L${x2} ${y2}${tick(x1, y1)}${tick(x2, y2)}" fill="none" stroke="#7F95AD" stroke-width="1"/>`);
    const t = 0.78, mx = x1 + (x2 - x1) * t, my = y1 + (y2 - y1) * t, ox = Math.cos(ang - Math.PI / 2) * 6 * k, oy = Math.sin(ang - Math.PI / 2) * 6 * k;
    out.push(text(mx + ox, my + oy, lcdFmt(a.inch) + '"', +Math.max(8, 11 * k).toFixed(1), 600, '#4E647C', `class="lcd-inch" transform="rotate(${+deg.toFixed(2)} ${+(mx + ox).toFixed(2)} ${+(my + oy).toFixed(2)})"`));
  }
  // name (and subtitle) in the middle, shrunk to fit the width
  const name = lcdName(a), sub = (a.sub || '').trim(), room = box.w - 16;
  let px = Math.min(40, Math.max(9, 15 * k)); while (px > 9 && lcdTextWidth(name, px, 700, font) > room) px -= 0.5;
  let spx = Math.min(30, Math.max(8, 11 * k)); while (sub && spx > 8 && lcdTextWidth(sub, spx, 400, font) > room) spx -= 0.5;
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const halo = a.aa ? 'stroke="#EEF4FA" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' : ''; // the text stays readable over the diagonal
  out.push(text(cx, sub ? cy - 2 : cy + px * 0.35, name, px, 700, '#14202C', 'class="lcd-name" ' + halo));
  if (sub) out.push(text(cx, cy + spx + 6 * k, sub, spx, 400, '#4E647C', 'class="lcd-sub" ' + halo));
  for (const d of drawn) if (d.over) out.push(d.over);
  return `<svg class="af24-glyph af50-lcd" viewBox="0 0 ${n.w} ${n.h}" preserveAspectRatio="none" fill="none" aria-hidden="true">${out.join('')}</svg>`;
}
function lcdDecorate(n, el) {
  if (!n.afLcd) return;
  lcdHandle(n, el);
  const font = getComputedStyle(el).fontFamily || 'sans-serif', key = JSON.stringify([n.afLcd, n.w, n.h, font, n.afLcdRows || null]);
  const g = el.querySelector(':scope > .af24-glyph');
  if (g && g.dataset.lcd === key) return;
  g?.remove(); el.querySelector(':scope > .af24-label:not(.af50-resize)')?.remove();
  el.insertAdjacentHTML('beforeend', lcdGlyph(n, font)); el.lastElementChild.dataset.lcd = key;
  el.setAttribute('aria-label', T('LCD 模組：', 'LCD module: ') + lcdName(n.afLcd));
}

/* ---------- proportional scaling: the bottom-right corner handle (shown when selected) ---------- */
// The handle carries .af24-label so the symbol CSS (L-af24: only glyph / label / pins / ports show) lets it through;
// it has no text, so the export skips it. Dragging keeps the top-left corner; one undo step when released.
function lcdHandle(n, el) {
  let h = el.querySelector(':scope > .af50-resize'); if (h) return h;
  h = document.createElement('div'); h.className = 'af24-label af50-resize'; h.title = T('拖曳以等比例縮放', 'Drag to scale proportionally');
  h.setAttribute('role', 'slider'); h.setAttribute('aria-label', T('LCD 模組比例', 'LCD module scale'));
  h.addEventListener('pointerdown', ev => lcdResizeStart(ev, n.id, h), true);
  el.append(h); return h;
}
let lcdDrag = null;
function lcdResizeStart(ev, id, h) {
  if (ev.button !== 0) return; const n = model.nodes.find(x => x.id === id); if (!n?.afLcd) return;
  ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
  if (selection?.type !== 'node' || selection.id !== id) select({ type: 'node', id });
  lcdDrag = { id, x0: ev.clientX, y0: ev.clientY, w0: n.w, h0: n.h, s0: n.afLcd.scale || 1, frame: 0 };
  // render() rebuilds the block (and this handle), so the drag listens on the window
  const move = e => { e.preventDefault(); e.stopImmediatePropagation(); lcdResizeMove(e); }, up = e => { e.stopImmediatePropagation(); window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); lcdResizeEnd(); };
  window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
}
function lcdResizeMove(e) {
  const d = lcdDrag; if (!d) return; const n = model.nodes.find(x => x.id === d.id); if (!n) return;
  const dx = (e.clientX - d.x0) / camera.z, dy = (e.clientY - d.y0) / camera.z;
  // project the pointer on the box diagonal: one factor for both sides
  const f = ((d.w0 + dx) * d.w0 + (d.h0 + dy) * d.h0) / (d.w0 * d.w0 + d.h0 * d.h0), s = lcdScale(d.s0 * f);
  if (s === n.afLcd.scale) return; n.afLcd.scale = s; lcdLayout(n);
  if (!d.frame) d.frame = requestAnimationFrame(() => { d.frame = 0; render(); notify(T(`比例 ${Math.round(n.afLcd.scale * 100)}%`, `Scale ${Math.round(n.afLcd.scale * 100)}%`)); });
}
function lcdResizeEnd() {
  const d = lcdDrag; lcdDrag = null; if (!d) return; if (d.frame) cancelAnimationFrame(d.frame);
  const n = model.nodes.find(x => x.id === d.id); if (!n) return; render();
  if ((n.afLcd.scale || 1) !== d.s0) { commit(); if (!model.nodes.includes(n)) return; inspector(); notify(T(`LCD 模組比例改為 ${Math.round(n.afLcd.scale * 100)}%。`, `LCD module scale set to ${Math.round(n.afLcd.scale * 100)}%.`)); }
}

/* ---------- changes: one undo step each, centre kept, on the grid ---------- */
let lcdLive = false;   // LQ6: true while lcdField previews a keystroke: change the module and redraw, nothing else
function lcdApply(n, patch, msg) {
  // the glass keeps its centre (connectors and FPCs grow around it)
  const c = z => [z.panel.x + z.panel.w / 2, z.panel.y + z.panel.h / 2], [px, py] = c(lcdGeom(n)), cx = n.x + px, cy = n.y + py;
  Object.assign(n.afLcd, patch); const lost = lcdLayout(n), [qx, qy] = c(lcdGeom(n));
  const g = typeof ggSize === 'function' && model.afGrid?.enabled ? ggSize() : 10;
  n.x = Math.round((cx - qx) / g) * g; n.y = Math.round((cy - qy) / g) * g;
  if (lcdLive) { window.afHoldInspector = true; try { render(); } finally { window.afHoldInspector = false; } return; } // the field being typed in stays
  render(); commit(); if (!model.nodes.includes(n)) return; // the grid check (L1535) refused it and restored the model with its own message
  inspector(); if (lost) notify(T(`${msg || '已更新 LCD 模組。'}${lost} 條接在已移除腳位上的線已刪除。`, `${msg || 'LCD module updated.'} ${lost} wire(s) on removed pins were deleted.`)); else if (msg) notify(msg);
}
function lcdRotate(n) {
  if (!n?.afLcd) return false; const a = n.afLcd, side = LCD_SIDES[(LCD_SIDES.indexOf(a.side) + 1) % 4], orient = a.orient === 'h' ? 'v' : 'h';
  lcdApply(n, { orient, side }, T(`LCD 模組已旋轉（${orient === 'h' ? '橫式' : '直式'}）。`, `LCD module turned (${orient === 'h' ? 'landscape' : 'portrait'}).`));
  return true;
}

/* ---------- inspector ---------- */
function lcdSeg(label, opts, cur, on) {
  const row = document.createElement('div'); row.className = 'af24-orient'; const l = document.createElement('span'); l.textContent = label; row.append(l);
  const g = document.createElement('div'); g.className = 'af24-seg'; g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', label);
  for (const [v, txt] of opts) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = txt; b.setAttribute('aria-checked', String(cur === v)); b.onclick = () => { if (cur !== v) on(v); }; g.append(b); }
  row.append(g); return row;
}
/* LQ6 (parts library audit; LB3 covered only the name and subtitle): every text field of the module previews on the
 * canvas while typing. Each keystroke runs the field's own save with lcdLive set (lcdApply changes the module and
 * redraws, without saving, an undo step or rebuilding the panel); Enter or leaving the field saves once as before; Esc,
 * or leaving with the text it had, puts the module back as it was before the first keystroke. */
function lcdField(label, value, ph, save, cls) {
  const l = document.createElement('label'); l.className = 'af50-field ' + (cls || ''); const cap = document.createElement('span'); cap.textContent = label;
  const i = document.createElement('input'); i.type = 'text'; i.maxLength = 60; i.value = value; i.placeholder = ph || '';
  // before the first previewed keystroke: the module (restored in place: the panel's closures hold that object), the
  // position and the wires (a half-typed name must not drop a wire for good: each preview starts from these wires)
  let before = null;
  const node = () => model.nodes.find(x => x.id === selection?.id && x.afLcd);
  const back = (b, layout) => { const a = b.n.afLcd; for (const k of Object.keys(a)) delete a[k]; Object.assign(a, JSON.parse(JSON.stringify(b.a))); b.n.x = b.x; b.n.y = b.y; model.edges = b.edges.slice(); if (layout) lcdLayout(b.n); };
  const restore = () => { const b = before; before = null; if (b && model.nodes.includes(b.n)) { back(b, true); window.afHoldInspector = true; try { render(); } finally { window.afHoldInspector = false; } } };
  const preview = () => { const n = before?.n || node(); if (!n) return; if (!before) before = { n, a: JSON.parse(JSON.stringify(n.afLcd)), x: n.x, y: n.y, edges: model.edges.slice() }; else model.edges = before.edges.slice(); lcdLive = true; try { save(i.value.trim()); } finally { lcdLive = false; } };
  const done = () => { const b = before; before = null; if (i.value.trim() === value.trim()) { before = b; restore(); return; } if (b && model.nodes.includes(b.n)) back(b, false); save(i.value.trim()); };
  i.addEventListener('input', ev => { if (!ev.isComposing) preview(); }); i.addEventListener('compositionend', preview);
  i.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); done(); } if (ev.key === 'Escape') { i.value = value; i.blur(); } });
  i.addEventListener('blur', done); l.append(cap, i); return l;
}
/** A collapsible category inside the module's panel (面板／驅動 IC／FPC 與連接器／背光); open unless the user closed it
 *  (remembered for the session). Not an .fb-group, so the shell's own group handling leaves it alone. */
const lcdOpen = new Map();
function lcdGroup(root, key, title) {
  const d = document.createElement('details'); d.className = 'af50-group'; d.dataset.lcdGroup = key; d.open = lcdOpen.get(key) ?? key === 'panel'; /* LM12c: only 面板 opens by default */
  const s = document.createElement('summary'); s.textContent = title; const b = document.createElement('div'); b.className = 'af50-gbody';
  d.addEventListener('toggle', () => lcdOpen.set(key, d.open)); d.append(s, b); root.append(d); return b;
}
function lcdPanel(n, panel) {
  if (!n.afLcd) return; const a = n.afLcd;
  // the inspector's basic group (open like any block's) holds the module's fields; its own fields and the other groups are hidden
  for (const d of panel.querySelectorAll(':scope > details.fb-group,:scope > details.pd-group')) if ((d.dataset.fbGroup || d.dataset.pdGroup) !== 'basic') d.hidden = true;
  const sec = panel.querySelector(':scope > details[data-fb-group="basic"],:scope > details[data-pd-group="basic"]'); if (!sec || sec.querySelector('.af50-name')) return;
  sec.classList.add('af50-lcd-panel'); sec.open = true; const sm = sec.querySelector(':scope > summary'); if (sm) sm.textContent = T('LCD 模組基本資料', 'LCD module basics'); // the shell opens the group whose title has 基本資料／Basic (L10374)
  const root = sec.querySelector(':scope > .fb-group-body,:scope > .pd-body') || sec; for (const c of [...root.children]) c.hidden = true;
  const body = lcdGroup(root, 'panel', T('面板', 'Panel'));
  // name: automatic from the size until edited; "back to automatic" when edited
  const name = lcdField(T('名稱', 'Name'), a.nameAuto ? '' : a.name, lcdAutoName(a), v => lcdApply(n, v && v !== lcdAutoName(a) ? { name: v, nameAuto: false } : { name: '', nameAuto: true }, T('已更新面板名稱。', 'Panel name updated.')), 'af50-name');
  body.append(name);
  if (!a.nameAuto) { const b = document.createElement('button'); b.type = 'button'; b.className = 'af24-flip af50-auto'; b.textContent = T('還原為自動名稱（依尺寸）', 'Back to the automatic name (from the size)'); b.onclick = () => lcdApply(n, { name: '', nameAuto: true }, T('名稱已依尺寸自動產生。', 'The name follows the size again.')); body.append(b); }
  body.append(lcdField(T('副標題（選填）', 'Subtitle (optional)'), a.sub || '', T('例如 1600 × 2560、型號', 'e.g. 1600 × 2560, model'), v => lcdApply(n, { sub: v }, T('已更新副標題。', 'Subtitle updated.')), 'af50-sub'));
  // size in inches: field + quick values
  {
    const row = document.createElement('div'); row.className = 'af24-orient af50-inch'; const l = document.createElement('label'); l.textContent = T('尺寸（吋）', 'Size (inch)'); l.htmlFor = 'af50-inch';
    const i = document.createElement('input'); i.id = 'af50-inch'; i.type = 'number'; i.min = 3; i.max = 40; i.step = 0.1; i.value = lcdFmt(a.inch);
    const set = v => { const x = lcdClean({ ...a, inch: v }).inch; if (x === a.inch) { i.value = lcdFmt(a.inch); return; } lcdApply(n, { inch: x }, T(`面板尺寸改為 ${lcdFmt(x)} 吋。`, `Panel size set to ${lcdFmt(x)}".`)); };
    i.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); set(i.value); } }); i.addEventListener('change', () => set(i.value));
    row.append(l, i); body.append(row);
    const q = document.createElement('div'); q.className = 'af24-presets af50-sizes'; q.setAttribute('role', 'group'); q.setAttribute('aria-label', T('常用尺寸', 'Common sizes'));
    for (const s of LCD_SIZES) { const b = document.createElement('button'); b.type = 'button'; b.textContent = lcdFmt(s) + '"'; b.setAttribute('aria-pressed', String(s === a.inch)); b.onclick = () => set(s); q.append(b); }
    body.append(q);
  }
  {
    const row = document.createElement('div'); row.className = 'af24-orient af50-scale'; const l = document.createElement('label'); l.textContent = T('比例（%）', 'Scale (%)'); l.htmlFor = 'af50-scale';
    const i = document.createElement('input'); i.id = 'af50-scale'; i.type = 'number'; i.min = LCD_SCALE[0] * 100; i.max = LCD_SCALE[1] * 100; i.step = 10; i.value = Math.round((a.scale || 1) * 100);
    const set = v => { const x = lcdScale(Number(v) / 100); if (x === (a.scale || 1)) { i.value = Math.round(x * 100); return; } lcdApply(n, { scale: x }, T(`LCD 模組比例改為 ${Math.round(x * 100)}%。`, `LCD module scale set to ${Math.round(x * 100)}%.`)); };
    i.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); set(i.value); } }); i.addEventListener('change', () => set(i.value));
    const q = document.createElement('div'); q.className = 'af24-presets af50-sizes af50-scales'; q.setAttribute('role', 'group'); q.setAttribute('aria-label', T('常用比例', 'Common scales'));
    for (const v of [75, 100, 150, 200]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = v + '%'; b.setAttribute('aria-pressed', String(Math.round((a.scale || 1) * 100) === v)); b.onclick = () => set(v); q.append(b); }
    row.append(l, i); body.append(row, q);
  }
  body.append(lcdSeg(T('方向', 'Orientation'), [['v', T('直式', 'Portrait')], ['h', T('橫式', 'Landscape')]], a.orient, v => lcdApply(n, { orient: v }, v === 'h' ? T('改為橫式。', 'Now landscape.') : T('改為直式。', 'Now portrait.'))));
  { const row = body.lastElementChild, b = document.createElement('button'); b.type = 'button'; b.className = 'af24-flip af24-turn af50-turn'; b.textContent = '↻ 90°'; b.title = T('順時針旋轉 90°（R）', 'Turn 90° clockwise (R)'); b.setAttribute('aria-label', b.title); b.onclick = () => lcdRotate(n); (row || body).append(b); } // LM12c: one button beside 直式／橫式
  { const l = document.createElement('label'); l.className = 'af41-check af50-aa'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = a.aa; cb.onchange = () => lcdApply(n, { aa: cb.checked }, cb.checked ? T('顯示有效區與對角尺寸。', 'Showing the active area and diagonal.') : T('隱藏有效區與對角尺寸。', 'Active area and diagonal hidden.')); l.append(cb, document.createTextNode(T('有效區與對角尺寸', 'Active area and diagonal'))); body.append(l); }
  for (const f of lcdPanelSteps) f(n, root);
  const tip = document.createElement('p'); tip.className = 'af23-hint'; tip.textContent = T('拖曳右下角縮放、R 旋轉；從連接器腳位拉線。', 'Drag the corner to scale, R to turn; wire from the connector pins.'); root.append(tip);
}

/* ---------- saved files keep the module ---------- */
afValidatePost[afValidatePost.length] = function lcdStep(__r, raw) {
  const c = __r;
  try {
    if (raw && Array.isArray(raw.nodes) && c && Array.isArray(c.nodes)) for (const n of c.nodes) {
      const s = raw.nodes.find(x => x && x.id === n.id); if (!s || s.afSym !== 'lcd') continue; const a = lcdClean(s.afLcd); if (!a) continue;
      n.afSym = 'lcd'; n.afRot = 0; n.afSize = 'M'; n.afLcd = a; for (const f of lcdValidateSteps) f(n, s); lcdLayout(n, c.afGrid?.enabled ? Number(c.afGrid.size) || 10 : 10, c);
    }
  } catch (e) { console.warn('lcd validate', e); }
  return c;
};
{ const css = document.createElement('style'); css.id = 'v2f-lcd-css'; css.textContent = '.af50-field{display:block;margin:0 0 10px}.af50-field>span{display:block;font-size:12px;color:#4A5765;margin-bottom:4px}.af50-field input{width:100%;box-sizing:border-box}.af50-auto{margin:-4px 0 12px!important;width:auto!important}.af50-inch input{width:96px!important;margin:0!important}.af50-sizes{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 12px}.af50-sizes button{min-width:0!important;padding:0 8px!important;height:26px}.af50-sizes button[aria-pressed=true]{background:#14202C!important;color:#fff!important;border-color:#14202C!important}.af50-lcd-panel .af24-orient{margin:0 0 10px}.af50-group{border-top:1px solid #E3E8EE;margin:0}.af50-group:first-of-type{border-top:0}.af50-group>summary{cursor:pointer;padding:10px 0;font-size:13px;font-weight:700;color:#14202C;list-style:none;display:flex;align-items:center;gap:6px}.af50-group>summary::before{content:"▸";color:#55657A;font-size:11px;transition:transform .15s}.af50-group[open]>summary::before{transform:rotate(90deg)}.af50-group>summary::-webkit-details-marker{display:none}.af50-gbody{padding:0 0 10px}.af50-scale input{width:96px!important;margin:0!important}#blocks .block.af24-sym>.af50-resize{display:none!important;position:absolute!important;right:-7px!important;bottom:-7px!important;left:auto!important;top:auto!important;width:12px!important;height:12px!important;padding:0!important;margin:0!important;border:1.5px solid #2B5C8A!important;border-radius:4px!important;background:#fff!important;cursor:nwse-resize!important;pointer-events:auto!important;z-index:5!important;box-sizing:border-box!important;transform:none!important}#blocks .block.af24-sym>.af50-resize::after{content:"";position:absolute;left:50%;top:50%;width:26px;height:26px;transform:translate(-50%,-50%)}#blocks .block.af24-sym.selected>.af50-resize,#blocks .block.af24-sym.ux-selected>.af50-resize{display:block!important}'; document.head.append(css); }
window.afLcd = { shape: lcdShape, decorate: lcdDecorate, panel: lcdPanel, layout: lcdLayout, rotate: lcdRotate, geom: lcdGeom, name: n => lcdName(n.afLcd), clean: lcdClean, sizes: LCD_SIZES };
// AR7 (architecture re-audit 2026-12-16): a language switch restores the open design while the new page is still being
// read (engine L975 activateDesign), before this patch has defined window.afLcd, so an LCD module was drawn as bare pin
// dots until something else redrew the canvas. Once every patch is installed (LCD steps of 91–95 included), a design
// holding a module is drawn again.
queueMicrotask(() => { if (Array.isArray(model?.nodes) && model.nodes.some(n => n.afLcd)) render(); });
