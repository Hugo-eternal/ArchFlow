/**
 * @patch LM1
 * @title LCD 模組（常用方塊）：面板外框、有效區與對角尺寸、可編輯名稱與副標題、尺寸、直式／橫式、R 旋轉；存檔 afLcd
 * @layer engine
 */
// docs/lcd-module.md. The whole module is ONE library part (n.afSym='lcd', registry entry blk_lcd): the engine's parts
// code (L3883 onward) hands it to window.afLcd at the same points as a connector (window.afConn): shape on insert,
// decorate on render, panel in the inspector, rotate for R, layout after a grid change. It is drawn as one .af24-glyph
// SVG (texts included, with their own font), so exports copy it like any symbol.
// n.afLcd = {inch, name, nameAuto, sub, orient:'v'|'h', side:'l'|'t'|'r'|'b', aa}
//   side: the glass edge (non-display border) where the driver ICs sit (LM2 adds the ICs); R turns the module
//   clockwise: the orientation flips and the glass edge moves to the next side, the text stays upright.
// LM2–LM5 add ICs, FPCs, connectors (the node's ports) and the backlight; geometry already leaves room (lcdGeom pad).
const LCD_SIZES = [7, 10.25, 12.3, 12.9, 14.6, 15.6];
const LCD_SIDES = ['l', 't', 'r', 'b'];
const lcdFmt = v => String(+(+v).toFixed(2));
const lcdAutoName = a => lcdFmt(a.inch) + ' inch Display';
const lcdName = a => (a.nameAuto || !String(a.name || '').trim()) ? lcdAutoName(a) : String(a.name).trim();
function lcdDefaults() { return { inch: 12.9, name: '', nameAuto: true, sub: '', orient: 'v', side: 'l', aa: true }; }
function lcdClean(a) {
  if (!a || typeof a !== 'object') return null;
  const d = lcdDefaults(), inch = Math.round(Math.max(3, Math.min(40, Number(a.inch) || d.inch)) * 100) / 100;
  const name = typeof a.name === 'string' ? a.name.slice(0, 60) : '';
  return { inch, name, nameAuto: a.nameAuto === false && !!name.trim() ? false : true, sub: typeof a.sub === 'string' ? a.sub.slice(0, 60) : '',
    orient: a.orient === 'h' ? 'h' : 'v', side: LCD_SIDES.includes(a.side) ? a.side : 'l', aa: a.aa !== false };
}
const lcdGrid = g => { g = g ?? (model.afGrid?.enabled ? Number(model.afGrid.size) || 10 : 10); return Math.max(10, g); };
/** Geometry in node coordinates: the panel rectangle, the glass edge band and the active area. */
function lcdGeom(n, g) {
  const a = n.afLcd, G = lcdGrid(g), R = v => Math.max(G, Math.round(v / G) * G);
  const long = R(140 + a.inch * 11), short = long - 2 * G * Math.round((long - long * 0.62) / (2 * G)); // long − short is an even number of cells, so a turn about the centre stays on the grid
  const pw = a.orient === 'h' ? long : short, ph = a.orient === 'h' ? short : long;
  const pad = { l: 0, t: 0, r: 0, b: 0 }; // LM2: room for the FPCs and connectors outside the glass
  const panel = { x: pad.l, y: pad.t, w: pw, h: ph };
  const E = 30, M = 12, ins = { l: M, t: M, r: M, b: M }; ins[a.side] = E;
  const aa = { x: panel.x + ins.l, y: panel.y + ins.t, w: pw - ins.l - ins.r, h: ph - ins.t - ins.b };
  const edgeLine = { l: [panel.x + E - 6, panel.y + 6, panel.x + E - 6, panel.y + ph - 6], r: [panel.x + pw - E + 6, panel.y + 6, panel.x + pw - E + 6, panel.y + ph - 6],
    t: [panel.x + 6, panel.y + E - 6, panel.x + pw - 6, panel.y + E - 6], b: [panel.x + 6, panel.y + ph - E + 6, panel.x + pw - 6, panel.y + ph - E + 6] }[a.side];
  return { w: pad.l + pw + pad.r, h: pad.t + ph + pad.b, panel, aa, edgeLine };
}
function lcdLayout(n, g) { if (!n?.afLcd) return; const z = lcdGeom(n, g); n.w = z.w; n.h = z.h; n.ports = n.ports || []; n.partNumber = lcdName(n.afLcd); n.title = n.afLcd.sub || ''; }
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
/** Pan so the module is in view (after the render that placed it). */
function lcdReveal(n) { requestAnimationFrame(() => { const v = document.getElementById('view'); camera.x = v.clientWidth / 2 - (n.x + n.w / 2) * camera.z; camera.y = v.clientHeight / 2 - (n.y + n.h / 2) * camera.z; applyCamera(); }); }

/* ---------- drawing: one SVG, texts included ---------- */
const lcdEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let lcdMeasure = null;
function lcdTextWidth(s, px, weight, font) { lcdMeasure = lcdMeasure || document.createElement('canvas').getContext('2d'); lcdMeasure.font = `${weight} ${px}px ${font}`; return lcdMeasure.measureText(s).width; }
function lcdGlyph(n, font) {
  const a = n.afLcd, z = lcdGeom(n), P = z.panel, A = z.aa, f = lcdEsc(font), out = [];
  const text = (x, y, s, px, weight, fill, extra = '') => `<text x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" font-family="${f}" font-size="${px}" font-weight="${weight}" fill="${fill}" ${/stroke=/.test(extra) ? '' : 'stroke="none" '}text-anchor="middle" ${extra}>${lcdEsc(s)}</text>`;
  out.push(`<rect class="lcd-glass" x="${P.x + 2}" y="${P.y + 2}" width="${P.w - 4}" height="${P.h - 4}" rx="12" fill="#ffffff" stroke="#14202C" stroke-width="4"/>`);
  out.push(`<path class="lcd-edge" d="M${z.edgeLine[0]} ${z.edgeLine[1]}L${z.edgeLine[2]} ${z.edgeLine[3]}" fill="none" stroke="#9AABBD" stroke-width="1"/>`);
  const box = a.aa ? A : { x: P.x + 8, y: P.y + 8, w: P.w - 16, h: P.h - 16 };
  if (a.aa) {
    out.push(`<rect class="lcd-aa" x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}" rx="2" fill="#EEF4FA" stroke="#7F95AD" stroke-width="1"/>`);
    // diagonal from bottom-left to top-right with the size along it
    const x1 = A.x + 10, y1 = A.y + A.h - 10, x2 = A.x + A.w - 10, y2 = A.y + 10, ang = Math.atan2(y2 - y1, x2 - x1), deg = ang * 180 / Math.PI;
    const tick = (x, y) => { const c = Math.cos(ang + Math.PI / 2) * 4, s = Math.sin(ang + Math.PI / 2) * 4; return `M${+(x - c).toFixed(2)} ${+(y - s).toFixed(2)}L${+(x + c).toFixed(2)} ${+(y + s).toFixed(2)}`; };
    out.push(`<path class="lcd-diag" d="M${x1} ${y1}L${x2} ${y2}${tick(x1, y1)}${tick(x2, y2)}" fill="none" stroke="#7F95AD" stroke-width="1"/>`);
    const t = 0.78, mx = x1 + (x2 - x1) * t, my = y1 + (y2 - y1) * t, ox = Math.cos(ang - Math.PI / 2) * 6, oy = Math.sin(ang - Math.PI / 2) * 6;
    out.push(text(mx + ox, my + oy, lcdFmt(a.inch) + '"', 11, 600, '#4E647C', `class="lcd-inch" transform="rotate(${+deg.toFixed(2)} ${+(mx + ox).toFixed(2)} ${+(my + oy).toFixed(2)})"`));
  }
  // name (and subtitle) in the middle, shrunk to fit the width
  const name = lcdName(a), sub = (a.sub || '').trim(), room = box.w - 16;
  let px = 15; while (px > 9 && lcdTextWidth(name, px, 700, font) > room) px -= 0.5;
  let spx = 11; while (sub && spx > 8 && lcdTextWidth(sub, spx, 400, font) > room) spx -= 0.5;
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const halo = a.aa ? 'stroke="#EEF4FA" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' : ''; // the text stays readable over the diagonal
  out.push(text(cx, sub ? cy - 2 : cy + px * 0.35, name, px, 700, '#14202C', 'class="lcd-name" ' + halo));
  if (sub) out.push(text(cx, cy + spx + 6, sub, spx, 400, '#4E647C', 'class="lcd-sub" ' + halo));
  return `<svg class="af24-glyph af50-lcd" viewBox="0 0 ${n.w} ${n.h}" preserveAspectRatio="none" fill="none" aria-hidden="true">${out.join('')}</svg>`;
}
function lcdDecorate(n, el) {
  if (!n.afLcd) return;
  const font = getComputedStyle(el).fontFamily || 'sans-serif', key = JSON.stringify([n.afLcd, n.w, n.h, font]);
  const g = el.querySelector(':scope > .af24-glyph');
  if (g && g.dataset.lcd === key) return;
  g?.remove(); el.querySelector(':scope > .af24-label')?.remove();
  el.insertAdjacentHTML('beforeend', lcdGlyph(n, font)); el.lastElementChild.dataset.lcd = key;
  el.setAttribute('aria-label', T('LCD 模組：', 'LCD module: ') + lcdName(n.afLcd));
}

/* ---------- changes: one undo step each, centre kept, on the grid ---------- */
function lcdApply(n, patch, msg) {
  const cx = n.x + n.w / 2, cy = n.y + n.h / 2; Object.assign(n.afLcd, patch); lcdLayout(n);
  const g = typeof ggSize === 'function' && model.afGrid?.enabled ? ggSize() : 10;
  n.x = Math.round((cx - n.w / 2) / g) * g; n.y = Math.round((cy - n.h / 2) / g) * g;
  render(); commit(); inspector(); if (msg) notify(msg);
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
function lcdField(label, value, ph, save, cls) {
  const l = document.createElement('label'); l.className = 'af50-field ' + (cls || ''); const cap = document.createElement('span'); cap.textContent = label;
  const i = document.createElement('input'); i.type = 'text'; i.maxLength = 60; i.value = value; i.placeholder = ph || '';
  const done = () => { if (i.value.trim() !== value.trim()) save(i.value.trim()); };
  i.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); done(); } if (ev.key === 'Escape') { i.value = value; i.blur(); } });
  i.addEventListener('blur', done); l.append(cap, i); return l;
}
function lcdPanel(n, panel) {
  if (!n.afLcd) return; const a = n.afLcd;
  // the inspector's basic group (open like any block's) holds the module's fields; its own fields and the other groups are hidden
  for (const d of panel.querySelectorAll(':scope > details.fb-group')) if (d.dataset.fbGroup !== 'basic') d.hidden = true;
  const sec = panel.querySelector(':scope > details[data-fb-group="basic"]'); if (!sec || sec.querySelector('.af50-name')) return;
  sec.classList.add('af50-lcd-panel'); sec.open = true; const sm = sec.querySelector(':scope > summary'); if (sm) sm.textContent = T('面板基本資料', 'Panel basics'); // the shell opens the group whose title has 基本資料／Basic (L10374)
  const body = sec.querySelector(':scope > .fb-group-body') || sec; for (const c of [...body.children]) c.hidden = true;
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
  body.append(lcdSeg(T('方向', 'Orientation'), [['v', T('直式', 'Portrait')], ['h', T('橫式', 'Landscape')]], a.orient, v => lcdApply(n, { orient: v }, v === 'h' ? T('改為橫式。', 'Now landscape.') : T('改為直式。', 'Now portrait.'))));
  { const row = document.createElement('div'); row.className = 'af24-orient'; const l = document.createElement('span'); l.textContent = T('旋轉', 'Turn'); const b = document.createElement('button'); b.type = 'button'; b.className = 'af24-flip af24-turn'; b.textContent = T('↻ 旋轉 90°', '↻ Turn 90°'); b.onclick = () => lcdRotate(n); row.append(l, b); body.append(row); }
  { const l = document.createElement('label'); l.className = 'af41-check af50-aa'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = a.aa; cb.onchange = () => lcdApply(n, { aa: cb.checked }, cb.checked ? T('顯示有效區與對角尺寸。', 'Showing the active area and diagonal.') : T('隱藏有效區與對角尺寸。', 'Active area and diagonal hidden.')); l.append(cb, document.createTextNode(T('有效區與對角尺寸', 'Active area and diagonal'))); body.append(l); }
  const tip = document.createElement('p'); tip.className = 'af23-hint'; tip.textContent = T('按 R 順時針旋轉 90°（文字保持正向）。驅動 IC、連接器與背光在後續版本加入。', 'Press R to turn it 90° clockwise (text stays upright). Driver ICs, connectors and the backlight come next.'); body.append(tip);
}

/* ---------- saved files keep the module ---------- */
afValidatePost[afValidatePost.length] = function lcdStep(__r, raw) {
  const c = __r;
  try {
    if (raw && Array.isArray(raw.nodes) && c && Array.isArray(c.nodes)) for (const n of c.nodes) {
      const s = raw.nodes.find(x => x && x.id === n.id); if (!s || s.afSym !== 'lcd') continue; const a = lcdClean(s.afLcd); if (!a) continue;
      n.afSym = 'lcd'; n.afRot = 0; n.afSize = 'M'; n.afLcd = a; lcdLayout(n);
    }
  } catch (e) { console.warn('lcd validate', e); }
  return c;
};
{ const css = document.createElement('style'); css.id = 'v2f-lcd-css'; css.textContent = '.af50-field{display:block;margin:0 0 10px}.af50-field>span{display:block;font-size:12px;color:#405366;margin-bottom:4px}.af50-field input{width:100%;box-sizing:border-box}.af50-auto{margin:-4px 0 12px!important;width:auto!important}.af50-inch input{width:96px!important;margin:0!important}.af50-sizes{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 12px}.af50-sizes button{min-width:0!important;padding:0 8px!important;height:26px}.af50-sizes button[aria-pressed=true]{background:#14202C!important;color:#fff!important;border-color:#14202C!important}.af50-lcd-panel .af24-orient{margin:0 0 10px}'; document.head.append(css); }
window.afLcd = { shape: lcdShape, decorate: lcdDecorate, panel: lcdPanel, layout: lcdLayout, rotate: lcdRotate, geom: lcdGeom, name: n => lcdName(n.afLcd), clean: lcdClean, sizes: LCD_SIZES };
