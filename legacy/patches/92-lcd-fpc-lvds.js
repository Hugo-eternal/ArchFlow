/**
 * @patch LM3
 * @title LCD 模組：合併一條 FPC（電源共用、LVDS 依 IC 編號）、LVDS 2 Port（Odd／Even）、Cascade SYNC 連線
 * @layer engine
 */
// docs/lcd-module.md §2–3. On the LM1/LM2 extension points (90-lcd-module.js, 91-lcd-drivers.js). Saved in afLcd:
//   fpc 'each' | 'merged' (merged: one FPC and one connector CN1 for all ICs; its pins in mpins, or automatic:
//   VDD AVDD AVEE VGH VGL once, then LVDS1, LVDS2… per IC), lvdsPorts 1 | 2 (2: every LVDS row becomes "… Odd" and
//   "… Even"), cascade (a purple SYNC line between neighbouring ICs on the glass edge: drawing only, no pins).
// Switching keeps the wires: each port moves to the pin with the matching name (LVDS → LVDS2 for IC 2 when merging,
// LVDS → LVDS Odd for 2 ports…); two ports landing on one pin keep both wires on that pin.
const lcdLvdsBase = name => /^LVDS\d*$/i.test(String(name).trim());
function lcdMergedPins(a) {
  if (Array.isArray(a.mpins) && a.mpins.length) return a.mpins;
  const lv = i => a.lvdsPorts === 2 ? [`LVDS${i + 1} Odd`, `LVDS${i + 1} Even`] : [`LVDS${i + 1}`];
  return ['VDD', 'AVDD', 'AVEE', 'VGH', 'VGL', ...[...Array(a.ics).keys()].flatMap(lv)];
}
lcdCleanSteps.push(function fpcLvdsClean(raw, out) {
  out.fpc = raw.fpc === 'merged' ? 'merged' : 'each';
  out.lvdsPorts = +raw.lvdsPorts === 2 ? 2 : 1;
  out.cascade = raw.cascade !== false; // the spec's default style shows SYNC between the ICs
  out.mtypes = Array.isArray(raw.mtypes) ? raw.mtypes.slice(0, LCD_MAXPINS).map(x => LCD_KINDS.includes(x) ? x : '') : null;
  out.mpins = Array.isArray(raw.mpins) && raw.mpins.length ? raw.mpins.slice(0, LCD_MAXPINS).map(x => typeof x === 'string' ? x.trim().slice(0, 16) : '') : null;
});
lcdConnSteps.push(function mergedConn(a, list) {
  if (a.fpc !== 'merged' || a.ics < 2) return list;
  return [{ i: 0, ics: [...Array(a.ics).keys()], pins: lcdMergedPins(a), types: a.mtypes || [], save: (pins, types) => ({ mpins: pins, mtypes: types }) }];
});

/** Apply an afLcd patch that changes the connectors; each wired port moves to the pin named map(cn, name) → [cn, name]. */
function lcdSwitch(n, patch, map, msg) {
  const a = n.afLcd, before = lcdConns(a), after = lcdConns({ ...a, ...patch }), taken = new Map();
  for (const p of n.ports || []) {
    const name = before.find(c => c.i === p.afCn)?.pins[p.afPin]; if (name === undefined) { p.afPin = -1; continue; }
    const [cn, nm] = map(p.afCn, name), pins = after.find(c => c.i === cn)?.pins || [], j = pins.indexOf(nm), key = cn + ':' + j;
    if (j < 0) { p.afPin = -1; continue; }
    const keep = taken.get(key);
    if (keep) { for (const e of model.edges) for (const r of [e.a, e.b]) if (r.node === n.id && r.port === p.id) r.port = keep; p.afPin = -1; continue; }
    taken.set(key, p.id); p.afCn = cn; p.afPin = j;
  }
  lcdApply(n, patch, msg);
}
const lcdExpand = list => list.flatMap(x => lcdLvdsBase(x) ? [x.trim() + ' Odd', x.trim() + ' Even'] : [x]);
const lcdContract = list => { const out = []; for (const x of list) { const m = /^(LVDS\d*) (Odd|Even)$/i.exec(String(x).trim()); if (!m) { out.push(x); continue; } if (!out.includes(m[1])) out.push(m[1]); } return out; };
function lcdSetLvds(n, ports) {
  const a = n.afLcd; if (a.lvdsPorts === ports) return;
  const f = ports === 2 ? lcdExpand : lcdContract, pins = a.pins.map(f), patch = { lvdsPorts: ports, pins, ptypes: pins.map((p, i) => lcdTypesByName(a.pins[i], a.ptypes?.[i], p)), mpins: a.mpins ? f(a.mpins) : null, mtypes: a.mpins ? lcdTypesByName(a.mpins, a.mtypes, f(a.mpins)) : null };
  lcdSwitch(n, patch, (cn, name) => [cn, ports === 2 ? (lcdLvdsBase(name) ? name.trim() + ' Odd' : name) : String(name).replace(/^(LVDS\d*) (Odd|Even)$/i, '$1')],
    ports === 2 ? T('LVDS 改為 2 Port（Odd／Even）。', 'LVDS now 2 ports (Odd / Even).') : T('LVDS 改為 1 Port。', 'LVDS now 1 port.'));
}
/** AQ9: the driver IC count can turn the shared connector on or off (it needs two ICs): wired ports follow their pin by
 *  name, as for the FPC layout, instead of keeping a row number that now names another pin (VDD → VGH). */
function lcdSetIcs(n, ics) {
  const a = n.afLcd; if (a.ics === ics) return;
  const merged = k => a.fpc === 'merged' && k >= 2, was = merged(a.ics), will = merged(ics);
  const map = was && !will ? (cn, name) => { const m = /^LVDS(\d)(.*)$/i.exec(String(name)); return m ? [+m[1] - 1, 'LVDS' + m[2]] : [0, name]; }
    : !was && will ? (cn, name) => [0, /^LVDS/i.test(name) ? String(name).replace(/^LVDS/i, 'LVDS' + (cn + 1)) : name]
    : (cn, name) => [cn, name];
  lcdSwitch(n, { ics }, map, T(`驅動 IC 改為 ${ics} 顆。`, `${ics} driver IC(s).`));
}
function lcdSetFpc(n, fpc) {
  const a = n.afLcd; if (a.fpc === fpc) return;
  const map = fpc === 'merged'
    ? (cn, name) => [0, /^LVDS/i.test(name) ? String(name).replace(/^LVDS/i, 'LVDS' + (cn + 1)) : name]
    : (cn, name) => { const m = /^LVDS(\d)(.*)$/i.exec(String(name)); return m ? [+m[1] - 1, 'LVDS' + m[2]] : [0, name]; };
  lcdSwitch(n, { fpc }, map, fpc === 'merged' ? T('FPC 合併為一條（電源共用，LVDS 依 IC 編號）。', 'One merged FPC (shared supplies, LVDS per IC).') : T('每顆 IC 各一條 FPC。', 'One FPC per IC.'));
}

/* ---------- Cascade: SYNC between neighbouring ICs, on the glass edge ---------- */
lcdDrawSteps.push(function cascadeDraw(n, z, ctx) {
  const a = n.afLcd, D = z.drivers; if (!D || !a.cascade || D.ics.length < 2) return {};
  const ox = z.panel.x, oy = z.panel.y, P = (u, v) => { const [x, y] = lcdMap(z, u, v); return [+(ox + x).toFixed(2), +(oy + y).toFixed(2)]; }, out = [];
  const vert = z.side === 'l' || z.side === 'r';
  for (let q = 1; q < D.ics.length; q++) {
    const s = D.ics[q - 1], e = D.ics[q], v0 = s.c + s.L / 2 + 2, v1 = e.c - e.L / 2 - 2; if (v1 - v0 < 8) continue;
    out.push(`<path class="lcd-sync" d="M${P(s.u, v0).join(' ')}L${P(s.u, v1).join(' ')}" fill="none" stroke="#6B4FA0" stroke-width="1.6"/>`);
    // the label beside the line, inside the glass
    const [x, y] = P(s.u - Math.max(9, s.T * 0.9), (v0 + v1) / 2), px = Math.max(10, Math.min(9 * D.kc + 1, s.T * 0.65)); // LM13a: not below 10 px
    out.push(`<text class="lcd-sync-label" x="${x}" y="${y}" font-family="${ctx.fontAttr}" font-size="${px}" font-weight="700" fill="#6B4FA0" stroke="none" text-anchor="middle" dominant-baseline="central"${vert ? ` transform="rotate(-90 ${x} ${y})"` : ''}>SYNC</text>`);
  }
  return { over: out.join('') };
});

/* ---------- inspector ---------- */
lcdPanelSteps.push(function fpcLvdsPanel(n, root) {
  const a = n.afLcd, body = root.querySelector('[data-lcd-group="fpc"] > .af50-gbody') || root;
  if (a.ics > 1) body.append(lcdSeg(T('連接器配置', 'Connector layout'), [['each', T('每顆 IC 一個', 'One per IC')], ['merged', T('共用一個', 'Shared')]], a.fpc, v => lcdSetFpc(n, v)));
  body.append(lcdSeg(T('LVDS 輸入', 'LVDS input'), [[1, '1 Port'], [2, T('2 Port（Odd／Even）', '2 ports (Odd / Even)')]], a.lvdsPorts, v => lcdSetLvds(n, v)));
  if (a.ics > 1) { const l = document.createElement('label'); l.className = 'af41-check af50-cascade'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = a.cascade; cb.onchange = () => lcdApply(n, { cascade: cb.checked }, cb.checked ? T('IC 之間顯示 SYNC（Cascade）。', 'SYNC shown between the ICs (cascade).') : T('隱藏 SYNC。', 'SYNC hidden.')); l.append(cb, document.createTextNode(T('Cascade：IC 之間的 SYNC 連線', 'Cascade: SYNC between the ICs'))); body.append(l); }
});
window.afLcd.conns = n => lcdConns(n.afLcd).map(c => ({ i: c.i, ics: c.ics, pins: [...c.pins] }));
window.afLcd.setFpc = lcdSetFpc; window.afLcd.setLvds = lcdSetLvds; window.afLcd.setIcs = lcdSetIcs;
