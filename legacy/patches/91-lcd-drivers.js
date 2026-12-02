/**
 * @patch LM2
 * @title LCD 模組驅動 IC 1–3 顆（位置、名稱 TDDI／DDI／Source IC）＋每顆 IC 的 FPC 與連接器（預設腳位 VDD／AVDD／AVEE／VGH／VGL／LVDS，只顯示已接線，連接器錯開不重疊）
 * @layer engine
 */
// docs/lcd-module.md §2–3. Registers on the LM1 extension points (90-lcd-module.js). Saved in afLcd:
//   ics (1–3), icBase ('TDDI'…; names are "TDDI 1", "TDDI 2" unless edited), icNames[i] ('' = automatic),
//   pins[i] (pin names of connector CN(i+1), one per row). (LM8f: no "wired pins only" — a saved `only` is ignored.)
// The ICs sit in the glass edge (afLcd.side, which R turns); each has an FPC to its own connector outside the glass.
// Wires end only on connector pins: the node's ports, one per visible row, on the node's outer edge on that side,
// carrying afCn (connector) and afPin (row). Port ids are kept by (afCn, afPin), so renaming or reordering keeps wires;
// pins that disappear take their wires with them (counted, as af41). The pin pitch stays on the grid (20 px, or two
// cells on a coarser grid) whatever the module's scale; the FPC and the ICs scale with the panel.
const LCD_PINS = ['VDD', 'AVDD', 'AVEE', 'VGH', 'VGL', 'LVDS'];
const LCD_IC_BASES = ['TDDI', 'DDI', 'Source IC']; // no Gate IC (user 2026-12-02: gate driving is GOA on the glass)
const LCD_MAXPINS = 30;
const LCD_PWR = /^(VDD|AVDD|AVEE|VGH|VGL|VCC|VDDI|VDDIO|IOVCC|VCI|VCOM|VSP|VSN|VIN|VLED|VBAT|ELVDD|ELVSS|PVDD|DVDD|VGHO|VGLO|LED\+)/i;
const LCD_GND = /^(GND|AGND|DGND|PGND|VSS)/i, LCD_BUS = /^(LVDS|MIPI|EDP|VBO|V-BY-ONE)/i;
/** Pin type from its name: supplies are power pins (their wires become power wires), LVDS and friends a bus input. */
const LCD_KINDS = ['power', 'gnd', 'signal', 'bus'];
/** LM7c: a pin's kind chosen in the panel ('' = from its name) → [port type, bus]. */
function lcdKindType(kind, name) { return kind === 'power' ? ['power', false] : kind === 'gnd' ? ['gnd', false] : kind === 'signal' ? ['io', false] : kind === 'bus' ? ['in', true] : lcdPinType(name); }
const lcdKindOf = t => t[1] ? 'bus' : t[0] === 'power' ? 'power' : t[0] === 'gnd' ? 'gnd' : 'signal';
/** Types follow their pins by name when the names change (new names: automatic). */
function lcdTypesByName(names, types, next) { const m = new Map(); names.forEach((x, j) => { if (!m.has(x)) m.set(x, types?.[j] || ''); }); return next.map(x => m.get(x) || ''); }
function lcdPinType(name) { const s = String(name || '').trim(); return LCD_GND.test(s) ? ['gnd', false] : LCD_PWR.test(s) ? ['power', false] : LCD_BUS.test(s) ? ['in', true] : ['io', false]; }
const LCD_FPC_COLORS = { copper: ['#F3DDC1', '#C99A6B', '#D9AE82', '銅色', 'Copper'], amber: ['#F6CB80', '#B98228', '#D9A04A', '琥珀', 'Amber'], blue: ['#D6E4F5', '#7FA3CC', '#9DB8DA', '藍', 'Blue'], green: ['#D5EBDD', '#6FA585', '#94BFA4', '綠', 'Green'], gray: ['#E3E7EC', '#8C9AAB', '#A9B4C1', '灰', 'Grey'], black: ['#3A4350', '#1E252E', '#6A7482', '黑', 'Black'] };
const lcdShade = (hex, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - f)).toString(16).padStart(2, '0')).join('');
/** FPC fill, outline and trace colours. */
function lcdFpcLook(a) { const p = LCD_FPC_COLORS[a.fpcColor]; return p ? { fill: p[0], stroke: p[1], trace: p[2] } : /^#[0-9a-f]{6}$/i.test(a.fpcColor || '') ? { fill: a.fpcColor, stroke: lcdShade(a.fpcColor, 0.35), trace: lcdShade(a.fpcColor, 0.18) } : lcdFpcLook({ fpcColor: 'copper' }); }
const lcdIcName = (a, i) => (a.icNames?.[i] || '').trim() || (a.icBase || 'TDDI') + (a.ics > 1 ? ' ' + (i + 1) : '');
const lcdPinsOf = (a, i) => (Array.isArray(a.pins?.[i]) && a.pins[i].length ? a.pins[i] : LCD_PINS);
// The connectors: by default one per IC (CN(i+1) = IC i). lcdConnSteps (a, list) → list may change them (LM3: one merged
// connector for all ICs). Each: { i: connector index (ports' afCn), ics: [IC indices it serves], pins, save(pins) → afLcd patch }.
const lcdConnSteps = [];
function lcdConns(a) {
  let list = [...Array(a.ics).keys()].map(i => ({ i, ics: [i], pins: lcdPinsOf(a, i), types: a.ptypes?.[i] || [], save: (pins, types) => { const all = a.pins.map(p => [...p]), at = (a.ptypes || [[], [], []]).map(t => [...t]); all[i] = pins; at[i] = types; return { pins: all, ptypes: at }; } }));
  for (const f of lcdConnSteps) list = f(a, list) || list;
  return list;
}

lcdCleanSteps.push(function driversClean(raw, out) {
  out.ics = [1, 2, 3].includes(+raw.ics) ? +raw.ics : 2;
  out.icBase = LCD_IC_BASES.includes(raw.icBase) ? raw.icBase : (typeof raw.icBase === 'string' && raw.icBase.trim() ? raw.icBase.trim().slice(0, 16) : 'TDDI');
  out.icNames = [0, 1, 2].map(i => typeof raw.icNames?.[i] === 'string' ? raw.icNames[i].trim().slice(0, 16) : '');
  out.pins = [0, 1, 2].map(i => { const p = raw.pins?.[i]; if (!Array.isArray(p)) return [...LCD_PINS]; const c = p.slice(0, LCD_MAXPINS).map(x => typeof x === 'string' ? x.trim().slice(0, 16) : ''); return c.length ? c : [...LCD_PINS]; });
  out.ptypes = [0, 1, 2].map(i => out.pins[i].map((_, j) => LCD_KINDS.includes(raw.ptypes?.[i]?.[j]) ? raw.ptypes[i][j] : ''));
  // LM7b: the FPC look (a preset or a custom #rrggbb fill) and how many traces each FPC shows
  out.fpcColor = LCD_FPC_COLORS[raw.fpcColor] || /^#[0-9a-f]{6}$/i.test(raw.fpcColor || '') ? String(raw.fpcColor).toLowerCase() : 'copper';
  out.fpcLines = Number.isInteger(+raw.fpcLines) && +raw.fpcLines >= 0 && +raw.fpcLines <= 12 ? +raw.fpcLines : 4;
});

/* ---------- geometry: canonical frame per side ----------
   u: distance outward from the glass edge (negative = inside the glass), v: along the edge from the panel's start.
   Connector i takes the slot [top_i, top_i + (rows + 2)·pitch]: its title in the first pitch (above the body), rows at
   top_i + (r + 2)·pitch, so every contact is on the grid. Everything below is relative to the panel's top-left corner. */
function lcdPitch(G) { return G > 10 ? 2 * G : 20; }
function lcdMap(z, u, v, s = z.side) { return s === 'l' ? [-u, v] : s === 'r' ? [z.pw + u, v] : s === 't' ? [v, -u] : [v, z.ph + u]; }
function lcdRows(n, a, d) {
  // visible rows per connector: all, or (only) the wired ones; the rest is one "+N" row
  const live = new Set(); for (const e of d.edges) for (const r of [e.a, e.b]) if (r.node === n.id) live.add(r.port);
  const rows = [];
  for (const cn of lcdConns(a)) {
    const i = cn.i, pins = cn.pins, wired = new Set((n.ports || []).filter(p => p.afCn === i && live.has(p.id)).map(p => p.afPin));
    const vis = pins.map((_, j) => j); void wired;
    rows.push({ vis, hidden: pins.length - vis.length });
  }
  return rows;
}
lcdGeomSteps.push(function driversGeom(n, z) {
  const a = n.afLcd, G = z.G, k = z.k, R = v => Math.round(v / G) * G, up = v => Math.ceil(v / G) * G, P = lcdPitch(G);
  const A = z.side === 'l' || z.side === 'r' ? z.ph : z.pw, m = a.ics, conns = lcdConns(a), mc = conns.length;
  const rows = n.afLcdRows?.length === mc && n.afLcdRows.every((r, q) => r.vis.every(j => j < conns[q].pins.length)) ? n.afLcdRows : conns.map(c => ({ vis: c.pins.map((_, j) => j), hidden: 0 }));
  const longest = Math.max(4, ...conns.flatMap(c => c.pins.map(x => x.length)));
  const STUB = G >= 20 ? G : 10, CW = up(Math.max(60, 30 + longest * 6.4)), F = up(Math.max(40, 50 * k));
  // connectors: centred on their IC, packed along the edge without overlapping (one pitch apart)
  const cns = []; let prev = -Infinity;
  for (let q = 0; q < mc; q++) {
    const cn = conns[q], centre = cn.ics.reduce((t, i) => t + A * (i + 0.5) / m, 0) / cn.ics.length;
    const r = rows[q], nr = r.vis.length + (r.hidden ? 1 : 0), H = (nr + 2) * P, want = R(centre - (nr + 3) / 2 * P), /* the rows (not the slot with its title) centred on its IC(s) */ top = Math.max(want, prev === -Infinity ? want : up(prev));
    cns.push({ i: cn.i, ics: cn.ics, pins: cn.pins, types: cn.types || [], top, want, H, rows: r }); prev = top + H;
  }
  // packing pushed some connectors along: shift the run back by the mean push, so the offsets are shared evenly
  const push = cns.reduce((t, c) => t + c.top - c.want, 0) / mc, back = R(push); if (back) for (const c of cns) c.top -= back;
  const lo = Math.min(0, cns[0].top), hi = Math.max(A, cns.at(-1).top + cns.at(-1).H);
  const out = STUB + CW + F, before = -lo, after = hi - A;
  if (z.side === 'l' || z.side === 'r') { z.pad[z.side] += out; z.pad.t += before; z.pad.b += after; } else { z.pad[z.side] += out; z.pad.l += before; z.pad.r += after; }
  // ICs in the glass edge band
  const T = Math.min(z.E - 6, Math.max(10, Math.round(14 * k))), Lc = Math.max(30, Math.min(A / m - 16 * k, 96 * k));
  const ics = [...Array(m).keys()].map(i => ({ i, c: A * (i + 0.5) / m, L: Lc, T, u: -z.E / 2 }));
  z.drivers = { P, STUB, CW, F, out, cns, ics };
});

lcdLayoutSteps.push(function driversPorts(n, z, d, pool) {
  const a = n.afLcd, D = z.drivers; if (!D) return [];
  const rows = lcdRows(n, a, d);
  // the rows can change the size (only wired pins): lay out again with them
  if (JSON.stringify(rows) !== JSON.stringify(n.afLcdRows || null)) { n.afLcdRows = rows; const z2 = lcdGeom(n, z.G); Object.assign(z, z2); n.w = z.w; n.h = z.h; }
  const Dz = z.drivers, ox = z.panel.x, oy = z.panel.y, out = [];
  for (const c of Dz.cns) {
    const pins = c.pins;
    c.rows.vis.forEach((j, r) => {
      const [x0, y0] = lcdMap(z, Dz.out, c.top + (r + 2) * Dz.P), x = ox + x0, y = oy + y0;
      const side = x <= 0.5 ? 'l' : x >= n.w - 0.5 ? 'r' : y <= 0.5 ? 't' : 'b', off = side === 'l' || side === 'r' ? y : x, len = side === 'l' || side === 'r' ? n.h : n.w;
      let k = pool.findIndex(p => p.afCn === c.i && p.afPin === j); const old = k >= 0 ? pool.splice(k, 1)[0] : null;
      const [type, bus] = lcdKindType(c.types[j], pins[j]), name = pins[j] || String(j + 1);
      const p = { ...(old || makePin(name, side, 0.5, type)), name, side, t: +(off / len).toFixed(4), type, showLabel: false, afCn: c.i, afPin: j };
      if (bus) p.afBus = true; else delete p.afBus;
      if (model.afGrid?.enabled || d.afGrid?.enabled) p.afGridOffset = off; else delete p.afGridOffset;
      out.push(p);
    });
  }
  return out;
});

/* ---------- drawing ---------- */
const LCD_PIN_INK = { power: '#A2541A', gnd: '#55657A', bus: '#1F7A6B', in: '#1F7A6B', io: '#22384F' };
lcdDrawSteps.push(function driversDraw(n, z, ctx) {
  const a = n.afLcd, D = z.drivers; if (!D) return {};
  const ox = z.panel.x, oy = z.panel.y, P = (u, v) => { const [x, y] = lcdMap(z, u, v); return [+(ox + x).toFixed(2), +(oy + y).toFixed(2)]; };
  const rect = (u1, u2, v1, v2) => { const [x1, y1] = P(u1, v1), [x2, y2] = P(u2, v2); return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }; };
  const poly = pts => pts.map(([u, v], i) => (i ? 'L' : 'M') + P(u, v).join(' ')).join('') + 'Z';
  const vert = z.side === 't' || z.side === 'b'; // connector text runs across the rows: turn it (bottom to top) on the top / bottom sides
  const text = (u, v, s, o) => { const [x, y] = P(u, v); const rot = o.rot ? ` transform="rotate(-90 ${x} ${y})"` : ''; return `<text x="${x}" y="${y}" font-family="${ctx.fontAttr}" font-size="${o.px}" font-weight="${o.w || 400}" fill="${o.fill}" stroke="none" text-anchor="${o.anchor || 'middle'}" dominant-baseline="central"${rot}${o.cls ? ` class="${o.cls}"` : ''}>${ctx.esc(s)}</text>`; };
  const under = [], over = [];
  // FPCs (over the glass edge, under the ICs): from the IC to the connector's inner face, with a few traces
  for (const c of D.cns) {
    // one FPC per connector; a merged FPC (LM3) starts under all of its ICs and narrows to the one connector
    const icsOf = c.ics.map(i => D.ics[i]), first = icsOf[0], last = icsOf.at(-1), half = first.L * 0.36, uIc = first.u, uNeck = D.F * 0.35, a1 = c.top + D.P * 1.7, a2 = c.top + c.H - D.P * 0.7; // symmetric about the rows
    const s0 = first.c - half, s1 = last.c + half;
    const look = lcdFpcLook(a);
    over.push(`<path class="lcd-fpc" d="${poly([[uIc, s0], [uNeck, s0], [D.F, a1], [D.F, a2], [uNeck, s1], [uIc, s1]])}" fill="${look.fill}" stroke="${look.stroke}" stroke-width="1"/>`);
    let tr = ''; const per = Math.ceil(a.fpcLines / icsOf.length);
    icsOf.forEach((ic, k) => { for (let q = 1; q <= per; q++) { const f = (k * per + q) / (icsOf.length * per + 1), w0 = ic.c - half + 2 * half * q / (per + 1), w1 = a1 + (a2 - a1) * f; tr += 'M' + P(uIc + 2, w0).join(' ') + 'L' + P(uNeck, w0).join(' ') + 'L' + P(D.F, w1).join(' '); } });
    if (tr) over.push(`<path class="lcd-trace" d="${tr}" fill="none" stroke="${look.trace}" stroke-width="0.8"/>`);
  }
  // ICs: dark chips with the name (vertical on the left / right edges)
  for (const ic of D.ics) {
    const r = rect(ic.u - ic.T / 2, ic.u + ic.T / 2, ic.c - ic.L / 2, ic.c + ic.L / 2), name = lcdIcName(a, ic.i), [cx, cy] = P(ic.u, ic.c);
    over.push(`<rect class="lcd-ic" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="2" fill="#14202C" stroke="none"/>`);
    let px = Math.max(7, Math.min(11, ic.T * 0.62)); while (px > 6 && lcdTextWidth(name, px, 700, ctx.font) > ic.L - 6) px -= 0.5;
    over.push(`<text class="lcd-ic-name" x="${cx}" y="${cy}" font-family="${ctx.fontAttr}" font-size="${px}" font-weight="700" fill="#ffffff" stroke="none" text-anchor="middle" dominant-baseline="central"${vert ? '' : ` transform="rotate(-90 ${cx} ${cy})"`}>${ctx.esc(name)}</text>`);
  }
  // connectors: number on the FPC side, name inside the body, contacts outward
  const nameAnchor = { l: 'start', r: 'end', t: 'end', b: 'start' }[z.side];
  for (const c of D.cns) {
    const r = rect(D.F, D.F + D.CW, c.top + D.P * 1.3, c.top + c.H - D.P * 0.5), pins = c.pins;
    over.push(`<rect class="lcd-cn" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="2" fill="#ffffff" stroke="#2A3A4B" stroke-width="1.2"/>`);
    over.push(text(D.F + D.CW / 2, c.top + D.P * 0.75, 'CN' + (c.i + 1), { px: 10, w: 700, fill: '#14202C', rot: vert, cls: 'lcd-cn-title' }));
    c.rows.vis.forEach((j, q) => {
      const v = c.top + (q + 2) * D.P, [type, bus] = lcdKindType(c.types[j], pins[j]);
      over.push(`<path class="lcd-stub" d="M${P(D.F + D.CW, v).join(' ')}L${P(D.out, v).join(' ')}" fill="none" stroke="#2A3A4B" stroke-width="1.2"/>`);
      over.push(text(D.F + 8, v, String(j + 1), { px: 9, fill: '#7A8A9B', rot: vert, cls: 'lcd-pin-no' }));
      over.push(text(D.F + D.CW - 6, v, pins[j] || String(j + 1), { px: 10, w: 600, fill: LCD_PIN_INK[bus ? 'bus' : type], anchor: nameAnchor, rot: vert, cls: 'lcd-pin' }));
    });
    if (c.rows.hidden) over.push(text(D.F + D.CW / 2, c.top + (c.rows.vis.length + 2) * D.P, '+' + c.rows.hidden, { px: 10, fill: '#7A8A9B', rot: vert, cls: 'lcd-more' }));
  }
  return { under: under.join(''), over: over.join('') };
});

/* ---------- inspector: 驅動 IC and FPC 與連接器 sections in the module's panel ---------- */
let lcdCnTab = 0;
const lcdKindLabel = k => ({ power: T('電源', 'power'), gnd: T('接地', 'ground'), signal: T('訊號', 'signal'), bus: T('匯流排', 'bus') })[k];
/** LM7c / LM8e (user picked option 1): pin kinds as a collapsible list that shows only the pins whose kind differs from
 *  the one their name gives (with "依名稱" to go back), plus one picker to change any other pin. Shared by the IC and
 *  BLU connectors. key: remembers open / closed (lcdOpen). */
function lcdTypeList(names, kinds, onChange, autos, key) {
  const d = document.createElement('details'); d.className = 'af50-types af50-pin-types'; d.open = lcdOpen.get(key) ?? false; d.addEventListener('toggle', () => lcdOpen.set(key, d.open));
  const custom = names.map((nm, j) => j).filter(j => kinds[j] !== autos[j]), sm = document.createElement('summary');
  sm.textContent = custom.length ? T(`腳位類型：${custom.length} 腳自訂`, `Pin types: ${custom.length} set by hand`) : T('腳位類型：全部依名稱', 'Pin types: all from the names');
  d.append(sm);
  const sel = (value, opts, label, on) => { const s = document.createElement('select'); for (const [v, t] of opts) { const o = document.createElement('option'); o.value = v; o.textContent = t; s.append(o); } s.value = value; s.setAttribute('aria-label', label); s.addEventListener('keydown', ev => ev.stopPropagation()); s.onchange = () => on(s.value); return s; };
  const kindOpts = (auto) => [['', T(`依名稱（${lcdKindLabel(auto)}）`, `From the name (${lcdKindLabel(auto)})`)], ...LCD_KINDS.map(k => [k, lcdKindLabel(k)])];
  for (const j of custom) { const row = document.createElement('label'); row.className = 'af50-blu-type'; const t = document.createElement('span'); t.textContent = names[j] || String(j + 1);
    row.append(t, sel(kinds[j], kindOpts(autos[j]), T(`${names[j]} 類型`, `${names[j]} type`), v => onChange(j, v))); d.append(row); }
  // any other pin: pick it, then its kind
  const rest = names.map((nm, j) => j).filter(j => !custom.includes(j));
  if (rest.length) { const row = document.createElement('div'); row.className = 'af50-type-pick'; const pick = sel(String(rest[0]), rest.map(j => [String(j), names[j] || String(j + 1)]), T('選擇腳位', 'Pick a pin'), () => { kind.value = autos[+pick.value]; });
    const kind = sel(autos[rest[0]], LCD_KINDS.map(k => [k, lcdKindLabel(k)]), T('設定類型', 'Set the type'), v => { const j = +pick.value; if (v !== autos[j]) onChange(j, v); });
    const lab = document.createElement('span'); lab.textContent = T('其他腳位', 'Other pin'); row.append(lab, pick, kind); d.append(row); }
  return d;
}
/** Pins renamed, added, removed or reordered: a wired port follows its pin by name (first unused match), so inserting a
 *  row above keeps the wire on VDD; a pin whose name is gone loses its port (and wire). */
function lcdRemapPins(n, i, before, after) {
  const taken = new Set();
  for (const p of (n.ports || []).filter(p => p.afCn === i)) {
    const name = before[p.afPin]; let j = after.findIndex((x, q) => x === name && !taken.has(q));
    if (j < 0 && after.length === before.length && !taken.has(p.afPin) && before.filter(x => x === name).length === 1 && !before.includes(after[p.afPin])) j = p.afPin; // renamed in place
    if (j < 0) { p.afPin = -1; continue; } taken.add(j); p.afPin = j;
  }
}
const lcdSection = lcdGroup; // categories of the module panel (90-lcd-module.js)
lcdPanelSteps.push(function driversPanel(n, root) {
  const a = n.afLcd;
  let body = lcdSection(root, 'ic', T('驅動 IC', 'Driver ICs'));
  body.append(lcdSeg(T('數量', 'Count'), [[1, '1'], [2, '2'], [3, '3']], a.ics, v => lcdApply(n, { ics: v }, T(`驅動 IC 改為 ${v} 顆。`, `${v} driver IC(s).`))));
  { const row = lcdSeg(T('位置', 'Edge'), [['l', T('左', 'Left')], ['r', T('右', 'Right')], ['t', T('上', 'Top')], ['b', T('下', 'Bottom')]], a.side, v => lcdApply(n, { side: v }, T('已移動驅動 IC 所在的玻璃邊。', 'Driver ICs moved to another edge.'))); row.classList.add('af50-sides'); body.append(row); }
  { const q = document.createElement('div'); q.className = 'af24-presets af50-sizes af50-icbase'; q.setAttribute('role', 'group'); q.setAttribute('aria-label', T('IC 種類', 'IC type'));
    for (const b0 of LCD_IC_BASES) { const b = document.createElement('button'); b.type = 'button'; b.textContent = b0; b.setAttribute('aria-pressed', String(a.icBase === b0)); b.onclick = () => lcdApply(n, { icBase: b0, icNames: ['', '', ''] }, T(`驅動 IC 改為 ${b0}。`, `Driver ICs set to ${b0}.`)); q.append(b); }
    body.append(q); }
  for (let i = 0; i < a.ics; i++) body.append(lcdField(T(`IC ${i + 1} 名稱`, `IC ${i + 1} name`), a.icNames[i] || '', lcdIcName({ ...a, icNames: [] }, i), v => { const names = [...a.icNames]; names[i] = v === lcdIcName({ ...a, icNames: [] }, i) ? '' : v; lcdApply(n, { icNames: names }, T('已更新 IC 名稱。', 'IC name updated.')); }, 'af50-icname'));
  body = lcdSection(root, 'fpc', T('FPC 與連接器', 'FPC and connectors'));
  const conns = lcdConns(a); if (lcdCnTab >= conns.length) lcdCnTab = 0;
  if (conns.length > 1) { const tabs = lcdSeg(T('連接器', 'Connector'), conns.map((c, q) => [q, 'CN' + (c.i + 1)]), lcdCnTab, v => { lcdCnTab = v; inspector(); }); tabs.classList.add('af50-cntabs'); body.append(tabs); }
  { const cn = conns[lcdCnTab], i = cn.i, cur = cn.pins, l = document.createElement('label'); l.className = 'af41-names af50-pins'; const cap = document.createElement('span'); cap.textContent = T(`CN${i + 1} 腳位名稱（一行一腳）`, `CN${i + 1} pin names (one per line)`);
    const ta = document.createElement('textarea'); ta.rows = Math.min(10, Math.max(4, cur.length)); ta.spellcheck = false; ta.value = cur.join('\n');
    const save = () => { const lines = ta.value.replace(/\r/g, '').split('\n'); while (lines.length && !lines.at(-1).trim()) lines.pop(); const pins = lines.slice(0, LCD_MAXPINS).map(x => x.trim().slice(0, 16)); if (!pins.length || JSON.stringify(pins) === JSON.stringify(cur)) return; lcdRemapPins(n, i, cur, pins); lcdApply(n, cn.save(pins, lcdTypesByName(cur, cn.types, pins)), T(`CN${i + 1} 已更新為 ${pins.length} 腳。`, `CN${i + 1} now has ${pins.length} pins.`)); };
    ta.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); save(); } if (ev.key === 'Escape') { ta.value = cur.join('\n'); ta.blur(); } });
    ta.addEventListener('blur', save); l.append(cap, ta); body.append(l);
    body.append(lcdTypeList(cur, cur.map((x, j) => lcdKindOf(lcdKindType(cn.types[j], x))), (j, kind) => { const types = cur.map((x, q) => q === j ? kind : (cn.types[q] || '')); lcdApply(n, cn.save([...cur], types), T(`${cur[j]} 改為${lcdKindLabel(kind)}腳。`, `${cur[j]} is now a ${lcdKindLabel(kind)} pin.`)); }, cur.map(x => lcdKindOf(lcdPinType(x))), 'types:cn' + i));
    const hint = document.createElement('p'); hint.className = 'af23-hint'; hint.textContent = T('類型預設依名稱（VDD、AVDD 這類為電源，GND 為接地，LVDS 為匯流排），可逐腳改；電源腳接出的線自動為電源線，匯流排腳為匯流排。不含 GND，可自行加入。', 'Types follow the names (VDD, AVDD… power, GND ground, LVDS bus) and can be changed per pin; wires from power pins become power wires, from bus pins bus wires. GND is not included; add it if needed.'); body.append(hint); }
  // LM7b: FPC colour (presets + custom) and trace count, for every FPC of the module (the backlight's too)
  { const row = document.createElement('div'); row.className = 'af24-orient af50-fpc-color'; const lab = document.createElement('span'); lab.textContent = T('FPC 顏色', 'FPC colour'); const g = document.createElement('div'); g.className = 'af50-swatches'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', lab.textContent);
    for (const [key, c] of Object.entries(LCD_FPC_COLORS)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'af50-sw'; b.style.background = c[0]; b.style.borderColor = c[1]; b.title = T(c[3], c[4]); b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(a.fpcColor === key)); b.onclick = () => lcdApply(n, { fpcColor: key }, T(`FPC 改為${c[3]}。`, `FPC colour: ${c[4]}.`)); g.append(b); }
    const custom = document.createElement('input'); custom.type = 'color'; custom.className = 'af50-sw-custom'; custom.value = lcdFpcLook(a).fill; custom.title = T('自訂顏色', 'Custom colour'); custom.setAttribute('aria-label', custom.title);
    custom.addEventListener('change', () => lcdApply(n, { fpcColor: custom.value.toLowerCase() }, T('已套用自訂 FPC 顏色。', 'Custom FPC colour applied.'))); g.append(custom);
    row.append(lab, g); body.append(row); }
  { const row = document.createElement('div'); row.className = 'af24-orient af50-fpc-lines'; const l = document.createElement('label'); l.textContent = T('走線數（每條 FPC）', 'Traces per FPC'); l.htmlFor = 'af50-fpc-lines';
    const wrap = document.createElement('div'); wrap.className = 'af41-stepper'; const i = document.createElement('input'); i.id = 'af50-fpc-lines'; i.type = 'number'; i.min = 0; i.max = 12; i.value = a.fpcLines;
    const set = v => { v = Math.max(0, Math.min(12, Math.round(+v || 0))); if (v === a.fpcLines) { i.value = v; return; } lcdApply(n, { fpcLines: v }, T(`FPC 走線改為 ${v} 條。`, `${v} traces per FPC.`)); };
    const btn = (t, d, lbl) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', lbl); b.onclick = () => set(a.fpcLines + d); return b; };
    i.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); set(i.value); } }); i.addEventListener('change', () => set(i.value));
    wrap.append(btn('−', -1, T('少一條', 'One fewer')), i, btn('+', 1, T('多一條', 'One more'))); row.append(l, wrap); body.append(row); }
});

/* ---------- saved files: the ports keep which connector row they are ---------- */
lcdValidateSteps.push(function driversValidate(n, s) {
  for (const p of n.ports || []) { const q = (s.ports || []).find(x => x && x.id === p.id); if (q && Number.isInteger(q.afCn) && q.afCn >= 0 && q.afCn < 3 && Number.isInteger(q.afPin) && q.afPin >= 0 && q.afPin < LCD_MAXPINS) { p.afCn = q.afCn; p.afPin = q.afPin; } }
  n.ports = (n.ports || []).filter(p => Number.isInteger(p.afCn));
});
{ const css = document.createElement('style'); css.id = 'v2f-lcd2-css'; css.textContent = '.af50-sec{margin:16px 0 8px!important}.af50-cntabs .af24-seg button{min-width:48px}.af50-pins{display:block;margin:6px 0 4px}.af50-pins>span{display:block;font-size:12px;color:#405366;margin-bottom:4px}.af50-pins textarea{width:100%;box-sizing:border-box;font-family:ui-monospace,Menlo,Consolas,monospace}.af50-icbase{margin:2px 0 10px}.af50-types{margin:4px 0 10px;border:1px solid #DCE3EB;border-radius:6px;padding:0 8px}.af50-types>summary{cursor:pointer;padding:7px 0;font-size:12px;color:#405366}.af50-types[open]{padding-bottom:8px}.af50-type-pick{display:flex;align-items:center;gap:6px;margin-top:6px;font-size:12px;color:#405366}.af50-type-pick select{width:auto;margin:0;min-width:0}.af50-swatches{display:flex;gap:5px;align-items:center;flex-wrap:wrap}.af50-sw{width:24px!important;height:24px!important;min-width:0!important;padding:0!important;margin:0!important;border:2px solid;border-radius:6px!important;cursor:pointer}.af50-sw[aria-pressed=true]{outline:2px solid #14202C;outline-offset:2px}.af50-sw-custom{width:28px!important;height:26px!important;padding:0!important;margin:0!important;border:1px solid #C5CFDA;border-radius:6px;background:none}.af50-fpc-lines input{width:52px!important;text-align:center}.af50-sides .af24-seg button{min-width:40px!important;padding:0 8px!important}'; document.head.append(css); }
window.afLcd.pinType = lcdPinType; window.afLcd.icName = (n, i) => lcdIcName(n.afLcd, i);
