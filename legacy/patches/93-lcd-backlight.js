/**
 * @patch LM4
 * @title LCD 模組背光：無／直下式（LED Driver 在模組內，BLU 連接器 VIN／EN／PWM）／側入式（外部 Driver，LED+／LED−）；疊層錯位、燈板評估、BLU 腳位可新增改名設類型
 * @layer engine
 */
// docs/lcd-module.md §4. On the LM1/LM2 extension points. Saved in afLcd.bl:
//   type 'none' | 'direct' | 'edge'; ser (LEDs per string), par (strings), vf (V), ifmA (mA per string), zones (direct),
//   drivers (LED Driver count, direct: on the backlight FPC); pins / types: the BLU connector's
//   pin names and types ('power' | 'signal' | 'bus' | '' = from the name) — null while the user has not edited them, so
//   switching direct ↔ edge swaps the default set; edited pins are kept.
// Drawing: a BLU layer offset behind the glass (away from the IC edge and the BLU edge) with "BLU · 直下式" beside it;
// no LEDs or zones in the active area. The BLU connector "CN·BLU" comes out of the edge next to the IC edge
// (clockwise before it: IC left → BLU bottom), outermost on that side. Its ports carry afCn 9.
const LCD_BLU_CN = 9;
const LCD_BLU_SIDE = { l: 'b', t: 'l', r: 't', b: 'r' }, LCD_OPP = { l: 'r', r: 'l', t: 'b', b: 't' };
const LCD_BL_DEF = { direct: [['VIN', 'power'], ['EN', 'signal'], ['PWM', 'signal']], edge: [['LED+', 'power'], ['LED−', 'bus']] };
const lcdNum = (v, lo, hi, def, dp = 0) => { const x = Number(v); if (!Number.isFinite(x)) return def; const f = 10 ** dp; return Math.round(Math.max(lo, Math.min(hi, x)) * f) / f; };
/** Auto type from the name: supplies power, LED− (the string returns) a bus, the rest signals. */
function lcdBluAuto(name) { const s = String(name || '').trim(); return /^LED\s*[−-]/i.test(s) ? 'bus' : LCD_GND.test(s) ? 'gnd' : LCD_PWR.test(s) ? 'power' : 'signal'; }
function lcdBluPins(bl) {
  if (bl.type === 'none') return [];
  const def = LCD_BL_DEF[bl.type], names = bl.pins || def.map(x => x[0]), types = bl.pins ? (bl.types || []) : def.map(x => x[1]);
  return names.map((nm, j) => ({ name: nm, type: LCD_KINDS.includes(types[j]) ? types[j] : lcdBluAuto(nm) }));
}
/** Board evaluation: total LEDs, string voltage, total current, power. */
// LM8c: series / parallel follow the type until edited — direct-lit is usually one LED per string (each string a zone),
// edge-lit several in series. bl.ser / bl.par are null while automatic.
// LM8d: LED Drivers (in the module for direct-lit, external for edge-lit) and their channels per driver; null = automatic.
const LCD_BL_NUM = { direct: { ser: 1, par: 48, drivers: 2, ch: 16 }, edge: { ser: 6, par: 4, drivers: 1, ch: 8 }, none: { ser: 1, par: 48, drivers: 2, ch: 16 } };
const lcdBlEff = bl => { const D = LCD_BL_NUM[bl.type]; return { ...bl, ser: bl.ser ?? D.ser, par: bl.par ?? D.par, drivers: bl.drivers ?? D.drivers, ch: bl.ch ?? D.ch }; };
function lcdBluEval(b0) { const bl = lcdBlEff(b0), leds = bl.ser * bl.par, v = bl.ser * bl.vf, i = bl.par * bl.ifmA; return { leds, v: +v.toFixed(2), mA: +i.toFixed(1), w: +(v * i / 1000).toFixed(2), channels: bl.drivers * bl.ch, short: bl.drivers * bl.ch < bl.par }; }

/** LM12b: the edge a backlight module leaves from, as a turn from the IC edge (1–3 clockwise; 3 = the default edge). */
const lcdBluSide = (ic, rel) => LCD_SIDES[(LCD_SIDES.indexOf(ic) + rel) % 4];
function lcdCleanBl(b0) {
  const b = b0 && typeof b0 === 'object' ? b0 : {};
  const pins = Array.isArray(b.pins) && b.pins.length ? b.pins.slice(0, LCD_MAXPINS).map(x => typeof x === 'string' ? x.trim().slice(0, 16) : '') : null;
  return { type: ['direct', 'edge'].includes(b.type) ? b.type : 'none', ser: lcdNum(b.ser ?? NaN, 1, 99, null), par: lcdNum(b.par ?? NaN, 1, 999, null), vf: lcdNum(b.vf, 0.5, 9.9, 3, 2), ifmA: lcdNum(b.ifmA, 1, 2000, 60, 1),
    zones: lcdNum(b.zones, 1, 9999, 48), drivers: lcdNum(b.drivers ?? NaN, 1, 8, null), ch: lcdNum(b.ch ?? NaN, 1, 128, null),
    card: b.card === true, // LM5
    cnHide: b.cnHide === true, // LM13b/d: the backlight module is not drawn and has no external pins (its pin list is kept)
    show: b.show && typeof b.show === 'object' ? Object.fromEntries(LCD_SHOW_KEYS.map(k => [k, b.show[k] === true])) : null, // LM12a: what the module shows (null = by type)
    rel: [1, 2, 3].includes(+b.rel) ? +b.rel : b.alt === true ? 1 : 3, label: typeof b.label === 'string' ? b.label.trim().slice(0, 24) : '',
    pins, types: pins && Array.isArray(b.types) ? pins.map((_, j) => LCD_KINDS.includes(b.types[j]) ? b.types[j] : '') : null };
}
// LM8a: one backlight, or two (rare): blN 1 | 2, the second in bl2 (its own type, pins, side, evaluation; ports afCn 10)
lcdCleanSteps.push(function bluClean(raw, out) { out.bl = lcdCleanBl(raw.bl); out.bl2 = lcdCleanBl(raw.bl2); out.blN = +raw.blN === 2 ? 2 : 1; });
/** The backlights drawn: [{ b (0 / 1), bl, cn (port afCn), auto (default name) }]. */
function lcdBls(a) { const two = a.blN === 2; return [[0, a.bl], ...(two ? [[1, a.bl2]] : [])].filter(([, bl]) => bl && bl.type !== 'none').map(([b, bl]) => ({ b, bl, cn: LCD_BLU_CN + b, auto: two ? 'BLU' + (b + 1) : 'BLU' })); }

/* ---------- geometry ---------- */
lcdGeomSteps.push(function bluGeom(n, z) {
  const list = lcdBls(n.afLcd); z.blus = []; z.blu = null; if (!list.length) return;
  const G = z.G, k = z.k, up = v => Math.ceil(v / G) * G, R = v => Math.round(v / G) * G, kc = lcdCnK(n.afLcd), P = lcdPitchK(G, kc), STUB = up((G >= 20 ? G : 10) * kc), off = up(Math.max(10, 8 * k)), lab = up(20 * Math.max(1, k)); // LM13a: the layer label grows with the panel (whole grid cells)
  // each one: the edge its FPC leaves from (one of the two next to the IC edge), its pins
  // LM9: the backlight is one module box against the glass. Title "CN#・BLU" (the type is on the layer label), the LED
  // Driver (direct-lit) as a small dark pill, then the pins. Left / right edges: title and pill are the first rows. Top /
  // bottom edges: they sit in a band next to the glass, written across, and the pins run along below them.
  const items = list.map(x => {
    const bs = lcdBluSide(z.side, x.bl.rel), pins = lcdBluPins(x.bl), across = bs === 't' || bs === 'b', direct = x.bl.type === 'direct', hid = x.bl.cnHide === true;
    if (hid) return { ...x, side: bs, pins: [], rows: 0, across, hid, band: 0, hdr: 0, sum: [], first: 0, H: 0, A: across ? z.pw : z.ph, CW0: 0 }; // LM13d: no module, no pins (the BLU layer stays)
    // LM13a: text and room × kc (title 12, summary and pill 10, pins 11 px at 100%)
    const e = lcdBlEff(x.bl), title = (x.bl.label || x.auto).length + 1 + lcdCnLabel(n.afLcd, 'blu' + x.b, 'CN3').length, drv = lcdShows(x.bl).drv ? `LED DRV ×${e.drivers} · ${e.ch}ch`.length : 0, sum = lcdBluShown(x.bl), sumF = getComputedStyle(document.body).fontFamily, words = Math.max(title * 8.4 + 20, drv * 6.6 + 26, ...sum.map(l => lcdTextWidth(l, 10, 400, sumF) + 24)) * kc, sumRows = Math.ceil(sum.length * 14 * kc / P); //
    const pinW = Math.max(4, ...pins.map(p => p.name.length + (p.type === 'bus' ? 4 : 0))) * 7 * kc;
    if (across) { const band = (drv ? 2 : 1) + sumRows, slots = Math.max(pins.length + 1, Math.ceil(words / P)), first = Math.floor((slots - pins.length - 1) / 2) + 1;
      return { ...x, side: bs, pins, rows: pins.length, across, band, sum, first, H: slots * P, A: z.pw, CW0: up(band * P + 22 * kc + pinW + 8 * kc) }; }
    const hdr = (drv ? 3 : 2) + sumRows;
    return { ...x, side: bs, pins, rows: pins.length, across, hdr, sum, first: hdr, H: (pins.length + hdr) * P, A: z.ph, CW0: up(Math.max(60 * kc, 30 * kc + pinW, words)) };
  });
  // the BLU layers: offset behind the glass (a second one further back) towards the sides away from the IC edge and the BLU edge
  // LM12b: two backlights are two halves side by side (left / right of the glass), one layer deep; the offset goes towards
  // the side opposite the IC edge and one of the two other sides without a backlight module
  const ax = LCD_OPP[z.side], perp = [LCD_BLU_SIDE[z.side], LCD_OPP[LCD_BLU_SIDE[z.side]]], ay = perp.find(s => !items.some(x => x.side === s)) || perp[1];
  z.pad[ax] = Math.max(z.pad[ax], off + lab); z.pad[ay] = Math.max(z.pad[ay], off);
  // connectors: outermost on their edge (past the IC connectors there); two on one edge share it (at ⅓ and ⅔)
  for (const side of ['l', 't', 'r', 'b']) {
    for (const x of items) if (x.hid && x.side === side) Object.assign(x, { P, STUB: 0, CW: 0, F: 0, out: 0, top: 0, ax, ay, off, lab, layer: x.b, kc }); // LM13d
    const g = items.filter(x => x.side === side && !x.hid); if (!g.length) continue;
    const CW = Math.max(...g.map(x => x.CW0)), F = z.pad[side] + (CW ? up(20 * kc) : 0), out = STUB + CW + F;
    g.forEach((x, q) => { const A = x.A; let top = R(A * (q + 1) / (g.length + 1) - x.H / 2); if (x.H <= A && g.length === 1) top = Math.max(0, Math.min(R(A - x.H), top));
      top += R(+(n.afLcd.cnOff?.['blu' + x.b]) || 0); // LM9b: dragged along the edge
      if (q && top < g[q - 1].top + g[q - 1].H) top = up(g[q - 1].top + g[q - 1].H);
      Object.assign(x, { P, STUB, CW, F, out, top, ax, ay, off, lab, layer: x.b, kc }); });
    z.pad[side] = out;
    // a long pin list may run past the corners: room on those sides, never on the IC edge (its pins must stay outermost)
    const A = g[0].A, lo = Math.min(0, ...g.map(x => x.top)), hi = Math.max(A, ...g.map(x => x.top + x.H)), [pa, pb] = side === 'l' || side === 'r' ? ['t', 'b'] : ['l', 'r'];
    if (pa !== z.side) z.pad[pa] = Math.max(z.pad[pa], -lo); if (pb !== z.side) z.pad[pb] = Math.max(z.pad[pb], hi - A);
  }
  z.blus = items; z.blu = items[0];
});

lcdLayoutSteps.push(function bluPorts(n, z, d, pool) {
  const out = [], ox = z.panel.x, oy = z.panel.y;
  for (const B of z.blus || []) B.pins.forEach((pin, j) => {
    const [x0, y0] = lcdMap(z, B.out, B.top + (j + B.first) * B.P, B.side), x = ox + x0, y = oy + y0, side = B.side, off = side === 'l' || side === 'r' ? y : x, len = side === 'l' || side === 'r' ? n.h : n.w;
    const k = pool.findIndex(p => p.afCn === B.cn && p.afPin === j), old = k >= 0 ? pool.splice(k, 1)[0] : null, type = pin.type === 'power' ? 'power' : pin.type === 'gnd' ? 'gnd' : 'in';
    const p = { ...(old || makePin(pin.name, side, 0.5, type)), name: pin.name || String(j + 1), side, t: +(off / len).toFixed(4), type, showLabel: false, afCn: B.cn, afPin: j };
    if (pin.type === 'bus') p.afBus = true; else delete p.afBus;
    if (model.afGrid?.enabled || d.afGrid?.enabled) p.afGridOffset = off; else delete p.afGridOffset;
    out.push(p);
  });
  return out;
});

/* ---------- drawing ---------- */
lcdDrawSteps.push(function bluDraw(n, z, ctx) {
  const all = { under: [], over: [] }, conns = lcdConns(n.afLcd).length;
  (z.blus || []).forEach((B, idx) => { const d = lcdDrawBlu(n, z, ctx, B, conns + 1 + idx); all.under.push(d.under); all.over.push(d.over); });
  return { under: all.under.reverse().join(''), over: all.over.join('') }; // the second layer behind the first
});
function lcdDrawBlu(n, z, ctx, B, cnNo) {
  const bl = B.bl;
  const ox = z.panel.x, oy = z.panel.y, P = (u, v) => { const [x, y] = lcdMap(z, u, v, B.side); return [+(ox + x).toFixed(2), +(oy + y).toFixed(2)]; };
  const rect = (u1, u2, v1, v2) => { const [x1, y1] = P(u1, v1), [x2, y2] = P(u2, v2); return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }; };
  const vert = B.side === 't' || B.side === 'b', k = z.k, under = [], over = [], kind = bl.type === 'direct' ? T('直下式', 'direct-lit') : T('側入式', 'edge-lit');
  const text = (u, v, s, o) => { const [x, y] = P(u, v); const rot = o.rot ? ` transform="rotate(-90 ${x} ${y})"` : ''; return `<text x="${x}" y="${y}" font-family="${ctx.fontAttr}" font-size="${o.px}" font-weight="${o.w || 400}" fill="${o.fill}" stroke="none" text-anchor="${o.anchor || 'middle'}" dominant-baseline="central"${rot}${o.cls ? ` class="${o.cls}"` : ''}>${ctx.esc(s)}</text>`; };
  // the BLU layer behind the glass, and its label on the far side
  const o = B.off, two = (z.blus || []).length === 2, dx = B.ax === 'r' ? o : B.ax === 'l' ? -o : B.ay === 'r' ? o : B.ay === 'l' ? -o : 0, dy = B.ax === 'b' ? o : B.ax === 't' ? -o : B.ay === 'b' ? o : B.ay === 't' ? -o : 0, along = (B.layer + 1) / ((z.blus || []).length + 1);
  { const half = two ? z.pw / 2 : z.pw, bx = ox + dx + 2 + (two && B.layer ? half : 0), bw = two ? half - 6 : z.pw - 4;
    under.push(`<rect class="lcd-blu" x="${+bx.toFixed(2)}" y="${oy + dy + 2}" width="${+bw.toFixed(2)}" height="${z.ph - 4}" rx="${+(12 * k).toFixed(1)}" fill="#E6EBF1" stroke="#8C9AAB" stroke-width="1.5"/>`); }
  { const side = B.ax, lx = side === 'r' ? ox + z.pw + dx + 10 : side === 'l' ? ox + dx - 10 : ox + z.pw * along + dx, ly = side === 'b' ? oy + z.ph + dy + 10 : side === 't' ? oy + dy - 10 : oy + z.ph * along + dy;
    under.push(`<text class="lcd-blu-label" x="${lx}" y="${ly}" font-family="${ctx.fontAttr}" font-size="${10 * Math.max(1, k)}" font-weight="700" fill="#55657A" stroke="none" text-anchor="middle" dominant-baseline="central"${side === 'l' || side === 'r' ? ` transform="rotate(90 ${lx} ${ly})"` : ''}>${ctx.esc(bl.label || B.auto + (two ? (B.layer ? T('（右）', ' (right)') : T('（左）', ' (left)')) : '') + '・' + kind)}</text>`); }
  // LM9: the module box (see the geometry step)
  const K = B.kc || 1;
  if (B.hid) return { under: under.join(''), over: '' }; // LM13d: only the BLU layer
  const nameAnchor = { l: 'start', r: 'end', t: 'end', b: 'start' }[B.side], title = `${lcdCnLabel(n.afLcd, 'blu' + B.b, 'CN' + cnNo)}・${bl.label || B.auto}`, e = lcdBlEff(bl), drv = `LED DRV ×${e.drivers} · ${e.ch}ch`;
  const flat = (u, v, s0, o) => { const [x, y] = P(u, v); return `<text x="${x}" y="${y}" font-family="${ctx.fontAttr}" font-size="${o.px}" font-weight="${o.w || 400}" fill="${o.fill}" stroke="none" text-anchor="middle" dominant-baseline="central"${o.cls ? ` class="${o.cls}"` : ''}>${ctx.esc(s0)}</text>`; };
  if (B.across) {
    const r = rect(B.F, B.F + B.CW, B.top + B.P * 0.3, B.top + B.H - B.P * 0.3), hb = rect(B.F, B.F + B.band * B.P + 6, B.top + B.P * 0.3, B.top + B.H - B.P * 0.3), mid = B.top + B.H / 2;
    over.push(`<rect class="lcd-cn lcd-blu-cn lcd-blu-module" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="4" fill="#ffffff" stroke="#2A3A4B" stroke-width="1.4"/>`);
    over.push(`<rect class="lcd-blu-head" x="${hb.x + 0.7}" y="${hb.y + 0.7}" width="${hb.w - 1.4}" height="${hb.h - 1.4}" rx="3" fill="#E6EBF1" stroke="none"/>`);
    over.push(flat(B.F + 11 * K, mid, title, { px: 12 * K, w: 700, fill: '#14202C', cls: 'lcd-cn-title' }));
    B.sum.forEach((l, q) => over.push(flat(B.F + (lcdShows(bl).drv ? 2 : 1) * B.P + (10 + q * 14) * K, mid, l, { px: 10 * K, fill: '#4A5765', cls: 'lcd-blu-sum' })));
    if (lcdShows(bl).drv) { const w = lcdTextWidth(drv, 10 * K, 700, ctx.font) + 12 * K, [cx, cy] = P(B.F + B.P + 9 * K, mid); over.push(`<rect class="lcd-led-drv" x="${+(cx - w / 2).toFixed(2)}" y="${+(cy - 8 * K).toFixed(2)}" width="${+w.toFixed(2)}" height="${16 * K}" rx="${8 * K}" fill="#14202C" stroke="none"/>`); over.push(flat(B.F + B.P + 9 * K, mid, drv, { px: 10 * K, w: 700, fill: '#ffffff', cls: 'lcd-led-drv-name' })); }
  } else {
    const r = rect(B.F, B.F + B.CW, B.top + B.P * 0.3, B.top + B.H - B.P * 0.5), hb = rect(B.F, B.F + B.CW, B.top + B.P * 0.3, B.top + B.P * (B.hdr - 0.55));
    over.push(`<rect class="lcd-cn lcd-blu-cn lcd-blu-module" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="4" fill="#ffffff" stroke="#2A3A4B" stroke-width="1.4"/>`);
    over.push(`<rect class="lcd-blu-head" x="${hb.x + 0.7}" y="${hb.y + 0.7}" width="${hb.w - 1.4}" height="${hb.h - 1.4}" rx="3" fill="#E6EBF1" stroke="none"/>`);
    over.push(flat(B.F + B.CW / 2, B.top + B.P * 0.85, title, { px: 12 * K, w: 700, fill: '#14202C', cls: 'lcd-cn-title' }));
    B.sum.forEach((l, q) => over.push(flat(B.F + B.CW / 2, B.top + B.P * (lcdShows(bl).drv ? 2.45 : 1.45) + (7 + q * 14) * K, l, { px: 10 * K, fill: '#4A5765', cls: 'lcd-blu-sum' })));
    if (lcdShows(bl).drv) { const w = lcdTextWidth(drv, 10 * K, 700, ctx.font) + 12 * K, [cx, cy] = P(B.F + B.CW / 2, B.top + B.P * 1.85); over.push(`<rect class="lcd-led-drv" x="${+(cx - w / 2).toFixed(2)}" y="${+(cy - 8 * K).toFixed(2)}" width="${+w.toFixed(2)}" height="${16 * K}" rx="${8 * K}" fill="#14202C" stroke="none"/>`); over.push(flat(B.F + B.CW / 2, B.top + B.P * 1.85, drv, { px: 10 * K, w: 700, fill: '#ffffff', cls: 'lcd-led-drv-name' })); }
  }
  const noU = B.across ? B.F + B.band * B.P + 14 * K : B.F + 8 * K;
  B.pins.forEach((pin, j) => {
    const v = B.top + (j + B.first) * B.P, label = pin.type === 'bus' && /^LED\s*[−-]/i.test(pin.name) ? `${pin.name} ×${e.par}` : pin.name;
    over.push(`<path class="lcd-stub" d="M${P(B.F + B.CW, v).join(' ')}L${P(B.out, v).join(' ')}" fill="none" stroke="#2A3A4B" stroke-width="1.2"/>`);
    over.push(text(noU, v, String(j + 1), { px: 10 * K, fill: '#607386', rot: vert, cls: 'lcd-pin-no' }));
    over.push(text(B.F + B.CW - 6 * K, v, label || String(j + 1), { px: 11 * K, w: 600, fill: LCD_PIN_INK[pin.type === 'signal' ? 'io' : pin.type], anchor: nameAnchor, rot: vert, cls: 'lcd-pin lcd-blu-pin' }));
  });
  return { under: under.join(''), over: over.join('') };
}

/* ---------- inspector: 背光 ---------- */
function lcdNumField(label, value, opt, save) {
  const l = document.createElement('label'); l.className = 'af50-num'; const cap = document.createElement('span'); cap.textContent = label;
  const i = document.createElement('input'); i.type = 'number'; i.value = value; Object.assign(i, opt);
  const done = () => { const v = Number(i.value); if (Number.isFinite(v) && v !== value) save(v); else i.value = value; };
  i.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); done(); } }); i.addEventListener('change', done);
  l.append(cap, i); return l;
}
let lcdBlTab = 0; // which backlight the panel edits (LM8a)
const lcdBlKey = () => lcdBlTab ? 'bl2' : 'bl';
const lcdBl = (n, patch, msg) => lcdApply(n, { [lcdBlKey()]: { ...n.afLcd[lcdBlKey()], ...patch } }, msg);
lcdPanelSteps.push(function bluPanel(n, body) {
  const a = n.afLcd;
  body = lcdSection(body, 'bl', T('背光', 'Backlight'));
  // LM8a: one or two backlights; with two, tabs pick the one to edit (the second starts as a copy leaving from the other edge)
  body.append(lcdSeg(T('片數', 'Backlights'), [[1, '1'], [2, '2']], a.blN, v => { if (v === 2 && a.bl2.type === 'none') lcdApply(n, { blN: 2, bl2: { ...a.bl, rel: a.bl.rel, label: '', pins: null, types: null } }, T('背光改為兩片。', 'Two backlights.')); else { if (v === 1) lcdBlTab = 0; lcdApply(n, { blN: v }, v === 2 ? T('背光改為兩片。', 'Two backlights.') : T('背光改為一片。', 'One backlight.')); } }));
  if (a.blN !== 2) lcdBlTab = 0;
  if (a.blN === 2) { const tabs = lcdSeg(T('編輯', 'Edit'), [[0, 'BLU1'], [1, 'BLU2']], lcdBlTab, v => { lcdBlTab = v; inspector(); }); tabs.classList.add('af50-cntabs'); body.append(tabs); }
  const bl = a[lcdBlKey()], CN = LCD_BLU_CN + lcdBlTab, AUTO = a.blN === 2 ? 'BLU' + (lcdBlTab + 1) : 'BLU';
  body.append(lcdSeg(T('型式', 'Type'), [['none', T('無', 'None')], ['direct', T('直下式', 'Direct')], ['edge', T('側入式', 'Edge')]], bl.type, v => { if (!bl.pins && bl.type !== 'none' && v !== 'none') lcdRemapPins(n, CN, LCD_BL_DEF[bl.type].map(x => x[0]), LCD_BL_DEF[v].map(x => x[0])); lcdBl(n, { type: v }, v === 'none' ? T('已移除背光。', 'Backlight removed.') : v === 'direct' ? T('背光改為直下式（LED Driver 在模組內）。', 'Direct-lit backlight (LED Driver in the module).') : T('背光改為側入式（LED Driver 在外部）。', 'Edge-lit backlight (external LED Driver).')); }));
  if (bl.type === 'none') return;
  { const l = document.createElement('label'); l.className = 'af41-check af50-blushow'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !bl.cnHide; // LM13b
    cb.onchange = () => lcdBl(n, { cnHide: !cb.checked }, cb.checked ? T('已顯示背光模塊。', 'Backlight module shown.') : T('已收起背光模塊（沒有對外接點；腳位設定保留）。', 'Backlight module hidden (no external pins; the pin list is kept).'));
    l.title = T('收起後不畫背光模塊，也沒有對外接點；已接的線會一起刪除（可復原）。', 'Hidden: no backlight module and no external pins; wires on them are deleted (undo available).');
    l.append(cb, document.createTextNode(T('顯示背光模塊（BLU 連接器）', 'Show the backlight module (BLU connector)'))); body.append(l); }
  // LM8g: the BLU name (layer label and connector title); automatic: "BLU・直下式" / "BLU"
  body.append(lcdField(T('BLU 名稱', 'BLU name'), bl.label || '', AUTO + '・' + (bl.type === 'direct' ? T('直下式', 'direct-lit') : T('側入式', 'edge-lit')), v => lcdBl(n, { label: v }, v ? T('已更新 BLU 名稱。', 'BLU name updated.') : T('BLU 名稱改回自動。', 'BLU name is automatic again.')), 'af50-blu-name'));
  // LM8b: which of the two edges next to the IC edge the backlight FPC leaves from (named as the module stands now)
  { const SN = { l: T('左', 'Left'), r: T('右', 'Right'), t: T('上', 'Top'), b: T('下', 'Bottom') }, sides = [3, 1, 2].map(r => [r, SN[lcdBluSide(a.side, r)]]);
    body.append(lcdSeg(T('輸出邊', 'Output edge'), sides, bl.rel, v => lcdBl(n, { rel: v }, T(`BLU 改由${SN[lcdBluSide(a.side, v)]}側輸出。`, `BLU now leaves from the ${SN[lcdBluSide(a.side, v)].toLowerCase()} edge.`)))); }
  const grid = document.createElement('div'); grid.className = 'af50-numgrid';
  grid.append(lcdNumField(T('串（每串顆數）', 'Series (LEDs per string)'), lcdBlEff(bl).ser, { min: 1, max: 99, step: 1 }, v => lcdBl(n, { ser: v })),
    lcdNumField(T('並（路數）', 'Parallel (strings)'), lcdBlEff(bl).par, { min: 1, max: 999, step: 1 }, v => lcdBl(n, { par: v })),
    lcdNumField('Vf（V）', bl.vf, { min: 0.5, max: 9.9, step: 0.1 }, v => lcdBl(n, { vf: v })),
    lcdNumField(T('If（mA／路）', 'If (mA per string)'), bl.ifmA, { min: 1, max: 2000, step: 1 }, v => lcdBl(n, { ifmA: v })));
  if (bl.type === 'direct') grid.append(lcdNumField(T('調光區數', 'Dimming zones'), bl.zones, { min: 1, max: 9999, step: 1 }, v => lcdBl(n, { zones: v })));
  grid.append(lcdNumField(bl.type === 'direct' ? T('LED Driver 顆數（模組內）', 'LED Drivers (in the module)') : T('LED Driver 顆數（外部）', 'LED Drivers (external)'), lcdBlEff(bl).drivers, { min: 1, max: 8, step: 1 }, v => lcdBl(n, { drivers: v })),
    lcdNumField(T('每顆通道數（ch）', 'Channels per driver'), lcdBlEff(bl).ch, { min: 1, max: 128, step: 1 }, v => lcdBl(n, { ch: v })));
  body.append(grid);
  // the evaluation (not checked against any driver limit)
  { const e = lcdBluEval(bl), t = document.createElement('dl'); t.className = 'af50-eval';
    for (const [k, v] of [[T('LED 總數', 'LEDs'), T(`${e.leds} 顆（${lcdBlEff(bl).ser}S${lcdBlEff(bl).par}P）`, `${e.leds} (${lcdBlEff(bl).ser}S${lcdBlEff(bl).par}P)`)], [T('串電壓', 'String voltage'), e.v.toFixed(1) + ' V'], [T('總電流', 'Total current'), (e.mA % 1 ? e.mA.toFixed(1) : e.mA) + ' mA'], [T('背光功耗', 'Backlight power'), e.w.toFixed(1) + ' W'], [T('Driver 通道', 'Driver channels'), `${lcdBlEff(bl).drivers} × ${lcdBlEff(bl).ch} = ${e.channels} ch`]]) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; t.append(dt, dd); }
    body.append(t);
    if (e.short) { const w = document.createElement('p'); w.className = 'af23-hint af50-warn'; w.textContent = T(`Driver 通道 ${e.channels} ch 少於並數 ${lcdBlEff(bl).par} 路（只提示）。`, `Driver channels (${e.channels}) are fewer than the ${lcdBlEff(bl).par} strings (a note only).`); body.append(w); } }
  // the BLU connector: names one per line, a type per pin
  const pins = lcdBluPins(bl), names = pins.map(p => p.name);
  { const l = document.createElement('label'); l.className = 'af41-names af50-pins af50-blu-pins'; const cap = document.createElement('span'); cap.textContent = T('BLU 連接器腳位（一行一腳）', 'BLU connector pins (one per line)');
    const ta = document.createElement('textarea'); ta.rows = Math.min(8, Math.max(3, names.length)); ta.spellcheck = false; ta.value = names.join('\n');
    const save = () => { const lines = ta.value.replace(/\r/g, '').split('\n'); while (lines.length && !lines.at(-1).trim()) lines.pop(); const next = lines.slice(0, LCD_MAXPINS).map(x => x.trim().slice(0, 16)); if (!next.length || JSON.stringify(next) === JSON.stringify(names)) return;
      lcdRemapPins(n, CN, names, next); const old = new Map(pins.map(p => [p.name, bl.pins ? (bl.types?.[names.indexOf(p.name)] || '') : ''])); lcdBl(n, { pins: next, types: next.map(x => old.get(x) || '') }, T(`BLU 連接器已更新為 ${next.length} 腳。`, `BLU connector now has ${next.length} pins.`)); };
    ta.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); save(); } if (ev.key === 'Escape') { ta.value = names.join('\n'); ta.blur(); } });
    ta.addEventListener('blur', save); l.append(cap, ta); body.append(l); }
  body.append(lcdTypeList(names, pins.map(p => p.type), (j, kind) => { const types = names.map((x, q) => q === j ? kind : (bl.pins ? (bl.types?.[q] || '') : pins[q].type)); lcdBl(n, { pins: [...names], types }, T(`${names[j]} 改為${lcdKindLabel(kind)}腳。`, `${names[j]} is now a ${lcdKindLabel(kind)} pin.`)); }, names.map(lcdBluAuto), 'types:blu' + lcdBlTab));
  if (bl.pins) { const b = document.createElement('button'); b.type = 'button'; b.className = 'af24-flip af50-auto'; b.textContent = T('BLU 腳位還原預設', 'Default BLU pins'); b.onclick = () => { lcdRemapPins(n, CN, names, LCD_BL_DEF[bl.type].map(x => x[0])); lcdBl(n, { pins: null, types: null }, T('BLU 腳位已還原預設。', 'Default BLU pins restored.')); }; body.append(b); }
});
lcdValidateSteps.push(function bluValidate(n, s) { for (const p of n.ports || []) { const q = (s.ports || []).find(x => x && x.id === p.id); if (q && (q.afCn === LCD_BLU_CN || q.afCn === LCD_BLU_CN + 1) && Number.isInteger(q.afPin) && q.afPin >= 0 && q.afPin < LCD_MAXPINS) { p.afCn = q.afCn; p.afPin = q.afPin; } } });
{ const css = document.createElement('style'); css.id = 'v2f-lcd4-css'; css.textContent = '.af50-numgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;margin:6px 0 10px}.af50-num{display:block}.af50-num>span{display:block;font-size:11px;color:#4A5765;margin-bottom:3px}.af50-num input{width:100%;box-sizing:border-box;margin:0!important}.af50-eval{display:grid;grid-template-columns:1fr auto;gap:4px 10px;margin:6px 0 12px;padding:8px 10px;border:1px solid #E3E7EB;border-radius:6px;background:#F7F9FB;font-size:12px}.af50-eval dt{color:#4A5765}.af50-warn{color:#B4362B!important}.af50-eval dd{margin:0;font-weight:700;color:#14202C;text-align:right}.af50-blu-types{display:grid;gap:4px;margin:4px 0 10px}.af50-blu-type{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px}.af50-blu-type select{width:auto;margin:0}'; document.head.append(css); }
window.afLcd.bluEval = (n, b = 0) => lcdBluEval(b ? n.afLcd.bl2 : n.afLcd.bl); window.afLcd.bluPins = (n, b = 0) => lcdBluPins(b ? n.afLcd.bl2 : n.afLcd.bl);
