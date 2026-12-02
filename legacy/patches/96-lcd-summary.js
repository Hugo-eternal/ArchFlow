/**
 * @patch LM5
 * @title LCD 模組背光：模塊上的摘要（型式・區數／燈條、LED Driver、串並與顆數、電壓電流功耗）與展開說明卡（串並圖例＋文字，不逐顆畫）
 * @layer engine
 */
// docs/lcd-module.md §4. Per backlight (bl / bl2): summary (default on) — lines in the backlight module's header (drawn by
// 93); card (default off) — a legend card beside the glass on the side away from the IC edge, joined to it by a dashed
// line: one string drawn (up to 3 LEDs, then ⋮) and two in parallel (then …), "N 串" / "M 並", a zone icon (direct-lit)
// or a light bar (edge-lit), and the numbers as text. Never one LED or zone at a time.
// LM12a (user 2026-12-02): the module shows only the items ticked in the panel. drv: the LED DRV label (direct-lit only:
// edge-lit drivers are outside the module), kind: type and zones / bars, driver: the LED Driver line, leds: series ×
// parallel and LED count, elec: voltage · current · power. Defaults when bl.show is null: direct-lit drv + kind,
// edge-lit kind. The legend card lists the same lines.
const LCD_SHOW_KEYS = ['drv', 'kind', 'driver', 'leds', 'elec'];
function lcdShows(bl) { const d = bl.type === 'direct' ? { drv: true, kind: true } : { kind: true }; const s = bl.show || d; return { drv: bl.type === 'direct' && !!s.drv, kind: !!s.kind, driver: !!s.driver, leds: !!s.leds, elec: !!s.elec }; }
function lcdBluShown(bl) { const s = lcdShows(bl), l = lcdBluSummary(bl); return [s.kind && l[0], s.driver && l[1], s.leds && l[2], s.elec && l[3]].filter(Boolean); }
const LCD_BAR_TEXT = { b: ['下', 'bottom'], t: ['上', 'top'], l: ['左', 'left'], r: ['右', 'right'], lr: ['左右', 'left + right'], tb: ['上下', 'top + bottom'] };
/** The summary lines, e.g. 直下式・48 區 / LED Driver ×2（模組內）· 16ch / 1S48P・48 顆 / 3.0 V・2880 mA・8.6 W. */
function lcdBluSummary(bl) {
  const e = lcdBlEff(bl), v = lcdBluEval(bl), direct = bl.type === 'direct', mA = v.mA % 1 ? v.mA.toFixed(1) : v.mA;
  return [
    direct ? T(`直下式・${bl.zones} 區`, `Direct-lit · ${bl.zones} zones`) : T(`側入式・燈條 ×${bl.bars}（${LCD_BAR_TEXT[bl.barSide][0]}）`, `Edge-lit · ${bl.bars} bar(s) (${LCD_BAR_TEXT[bl.barSide][1]})`),
    T(`LED Driver ×${e.drivers}（${direct ? '模組內' : '外部'}）· ${e.ch}ch`, `LED Driver ×${e.drivers} (${direct ? 'in the module' : 'external'}) · ${e.ch}ch`),
    T(`${e.ser}S${e.par}P・${v.leds} 顆`, `${e.ser}S${e.par}P · ${v.leds} LEDs`),
    `${v.v.toFixed(1)} V・${mA} mA・${v.w.toFixed(1)} W`,
  ];
}

/* ---------- the card: beside the glass, away from the IC edge ---------- */
const LCD_CARD = { w: 200, gap: 16 };
function lcdCardH(bl) { return 48 + 66 + 4 * 14 + 12; }
lcdGeomSteps.push(function cardGeom(n, z) {
  z.cards = []; const list = (z.blus || []).filter(B => B.bl.card); if (!list.length) return;
  const side = LCD_OPP[z.side], depth = (side === 'l' || side === 'r') ? LCD_CARD.w : Math.max(...list.map(B => lcdCardH(B.bl)));
  const start = Math.max(z.pad[side], (z.blus.length) * 20 + 30) + LCD_CARD.gap; z.pad[side] = start + depth + 4;
  // along the side: one card centred, two side by side
  const A = side === 'l' || side === 'r' ? z.ph : z.pw, sizes = list.map(B => side === 'l' || side === 'r' ? lcdCardH(B.bl) : LCD_CARD.w), total = sizes.reduce((t, s) => t + s, 0) + (list.length - 1) * 12;
  let v = A / 2 - total / 2; const [pa, pb] = side === 'l' || side === 'r' ? ['t', 'b'] : ['l', 'r'];
  if (v < 0 && pa !== z.side) z.pad[pa] = Math.max(z.pad[pa], Math.ceil(-v / z.G) * z.G); if (v + total > A && pb !== z.side) z.pad[pb] = Math.max(z.pad[pb], Math.ceil((v + total - A) / z.G) * z.G);
  list.forEach((B, q) => { z.cards.push({ B, side, u: start, v, w: side === 'l' || side === 'r' ? LCD_CARD.w : sizes[q], h: side === 'l' || side === 'r' ? sizes[q] : depth }); v += sizes[q] + 12; });
});
lcdDrawSteps.push(function cardDraw(n, z, ctx) {
  if (!z.cards?.length) return {};
  const ox = z.panel.x, oy = z.panel.y, out = [], esc = ctx.esc, f = ctx.fontAttr;
  const t = (x, y, s, px, w, fill, anchor = 'start', cls = '') => `<text x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" font-family="${f}" font-size="${px}" font-weight="${w}" fill="${fill}" stroke="none" text-anchor="${anchor}" dominant-baseline="central"${cls ? ` class="${cls}"` : ''}>${esc(s)}</text>`;
  for (const c of z.cards) {
    // card rectangle in node coordinates (upright, whatever the side)
    const s = c.side, x = ox + (s === 'r' ? z.pw + c.u : s === 'l' ? -c.u - c.w : c.v), y = oy + (s === 'b' ? z.ph + c.u : s === 't' ? -c.u - c.h : c.v), bl = c.B.bl, e = lcdBlEff(bl), direct = bl.type === 'direct';
    // the dashed line from the glass edge to the card
    const [gx, gy, cx, cy] = s === 'r' ? [ox + z.pw, y + c.h / 2, x, y + c.h / 2] : s === 'l' ? [ox, y + c.h / 2, x + c.w, y + c.h / 2] : s === 'b' ? [x + c.w / 2, oy + z.ph, x + c.w / 2, y] : [x + c.w / 2, oy, x + c.w / 2, y + c.h];
    out.push(`<path class="lcd-card-link" d="M${gx} ${gy}L${cx} ${cy}" fill="none" stroke="#8C9AAB" stroke-width="1" stroke-dasharray="4 3"/>`);
    out.push(`<rect class="lcd-card" x="${x}" y="${y}" width="${c.w}" height="${c.h}" rx="6" fill="#ffffff" stroke="#8C9AAB" stroke-width="1"/>`);
    out.push(t(x + 10, y + 14, (bl.label || c.B.auto) + T('・背光說明', ' · backlight'), 10, 700, '#14202C', 'start', 'lcd-card-title'));
    out.push(t(x + c.w - 10, y + 14, direct ? T('直下式', 'Direct') : T('側入式', 'Edge'), 9, 600, '#55657A', 'end'));
    // the strings: two drawn (each up to 3 LEDs, then ⋮), then …; "N 串" beside, "M 並" under
    const led = (lx, ly) => `<path d="M${lx - 5} ${ly - 4}H${lx + 5}L${lx} ${ly + 4}Z" fill="#F2C14E" stroke="#8A5A00" stroke-width="0.8"/><path d="M${lx - 5} ${ly + 4.5}H${lx + 5}" stroke="#8A5A00" stroke-width="0.9"/>`;
    const n3 = Math.min(3, e.ser), top = y + 32, step = 13;
    for (const [k, lx] of [[0, x + 22], [1, x + 44]]) {
      out.push(`<path d="M${lx} ${top - 4}V${top + n3 * step + (e.ser > 3 ? 12 : 0) + 2}" stroke="#8A5A00" stroke-width="0.8" fill="none"/>`);
      for (let q = 0; q < n3; q++) out.push(led(lx, top + 6 + q * step));
      if (e.ser > 3) out.push(t(lx, top + 6 + n3 * step + 2, '⋮', 10, 700, '#8A5A00', 'middle'));
      void k;
    }
    out.push(`<path d="M${x + 16} ${top - 4}H${x + 60}" stroke="#8A5A00" stroke-width="0.8"/>`, t(x + 62, top - 4, 'LED+', 8, 600, '#A2541A'));
    if (e.par > 2) out.push(t(x + 60, top + 22, '…', 12, 700, '#8A5A00', 'middle'));
    out.push(t(x + 76, top + 18, T(`${e.ser} 串`, `${e.ser} in series`), 9, 700, '#14202C'), t(x + 22, top + 66, T(`${e.par} 並`, `${e.par} strings`), 9, 700, '#14202C'));
    // zones (direct-lit) or the light bar (edge-lit)
    const ix = x + c.w - 52, iy = top - 2;
    if (direct) { for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) out.push(`<rect x="${ix + q * 10}" y="${iy + r * 10}" width="9" height="9" rx="1" fill="#EEF4FA" stroke="#7F95AD" stroke-width="0.7"/>`); out.push(t(ix + 20, iy + 40, T(`${bl.zones} 區`, `${bl.zones} zones`), 9, 700, '#14202C', 'middle')); }
    else { out.push(`<rect x="${ix}" y="${iy + 8}" width="40" height="9" rx="2" fill="#F2C14E" stroke="#8A5A00" stroke-width="0.7"/>`); for (let q = 0; q < 5; q++) out.push(`<circle cx="${ix + 5 + q * 7.5}" cy="${iy + 12.5}" r="1.6" fill="#fff"/>`); out.push(t(ix + 20, iy + 30, T(`燈條 ×${bl.bars}`, `${bl.bars} bar(s)`), 9, 700, '#14202C', 'middle')); out.push(t(ix + 20, iy + 42, T(LCD_BAR_TEXT[bl.barSide][0], LCD_BAR_TEXT[bl.barSide][1]), 8, 400, '#55657A', 'middle')); }
    // the numbers
    lcdBluShown(bl).forEach((l, q) => out.push(t(x + 10, y + 114 + q * 14, l, 9, q ? 400 : 600, '#4A5765', 'start', 'lcd-card-line')));
  }
  return { over: out.join('') };
});

/* ---------- inspector: two switches per backlight ---------- */
lcdPanelSteps.push(function summaryPanel(n, root) {
  const body = root.querySelector('[data-lcd-group="bl"] > .af50-gbody'), a = n.afLcd, bl = a[lcdBlKey()]; if (!body || !bl || bl.type === 'none') return;
  // LM12a: what the backlight module shows
  const s = lcdShows(bl), box = document.createElement('fieldset'); box.className = 'af50-show'; const lg = document.createElement('legend'); lg.textContent = T('背光模塊顯示', 'Shown on the backlight module'); box.append(lg);
  const items = [...(bl.type === 'direct' ? [['drv', 'LED DRV 標籤', 'LED DRV label']] : []), ['kind', bl.type === 'direct' ? '型式・區數' : '型式・燈條', bl.type === 'direct' ? 'Type · zones' : 'Type · bars'], ['driver', 'LED Driver', 'LED Driver'], ['leds', '串並・顆數', 'Series × parallel · LEDs'], ['elec', '電壓・電流・功耗', 'Voltage · current · power']];
  for (const [k, zh, en] of items) { const l = document.createElement('label'); l.className = 'af41-check af50-show-' + k; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = s[k];
    cb.onchange = () => lcdBl(n, { show: { ...s, [k]: cb.checked } }, cb.checked ? T(`背光模塊顯示「${zh}」。`, `Showing ${en}.`) : T(`背光模塊不顯示「${zh}」。`, `${en} hidden.`)); l.append(cb, document.createTextNode(T(zh, en))); box.append(l); }
  body.append(box);
  const l = document.createElement('label'); l.className = 'af41-check af50-card'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!bl.card;
  cb.onchange = () => lcdBl(n, { card: cb.checked }, cb.checked ? T('已顯示說明卡。', 'Legend card on.') : T('已隱藏說明卡。', 'Legend card off.')); l.append(cb, document.createTextNode(T('展開說明卡', 'Show the legend card'))); body.append(l);
});
window.afLcd.bluSummary = (n, b = 0) => lcdBluSummary(b ? n.afLcd.bl2 : n.afLcd.bl); window.afLcd.bluShown = (n, b = 0) => lcdBluShown(b ? n.afLcd.bl2 : n.afLcd.bl);
