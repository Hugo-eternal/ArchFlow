/**
 * @patch LM9b
 * @title LCD 模組的連接器可沿玻璃邊拖曳（預設對齊 IC，可還原對齊）；背光模塊可拖到任一非 IC 邊（LM12b）
 * @layer engine
 */
// Saved in afLcd.cnOff: { cn0…cn2 (IC connectors), blu0 / blu1 (backlight modules) } → offset along the edge in px (the
// geometry steps of 91 / 93 add it and keep the order without overlaps). A press on a connector or backlight module box
// drags it along its edge (on the grid); the wires follow its pins; one undo step when released.
lcdCleanSteps.push(function cnOffClean(raw, out) {
  const o = {}; for (const [k, v] of Object.entries(raw.cnOff && typeof raw.cnOff === 'object' ? raw.cnOff : {})) if (/^(cn[0-2]|blu[01])$/.test(k) && Number.isFinite(+v) && +v) o[k] = Math.max(-3000, Math.min(3000, Math.round(+v)));
  out.cnOff = o;
});
/** The connector / module boxes in node coordinates: [{ key, side, x, y, w, h }]. */
function lcdBoxes(n) {
  const z = lcdGeom(n), ox = z.panel.x, oy = z.panel.y, out = [];
  const box = (key, side, u1, u2, v1, v2) => { const [x1, y1] = lcdMap(z, u1, v1, side), [x2, y2] = lcdMap(z, u2, v2, side); out.push({ key, side, x: ox + Math.min(x1, x2), y: oy + Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }); };
  const D = z.drivers; if (D) for (const c of D.cns) box('cn' + c.i, z.side, D.F, D.F + D.CW + D.STUB, c.top, c.top + c.H);
  for (const B of z.blus || []) box('blu' + B.b, B.side, B.F, B.F + B.CW + B.STUB, B.top, B.top + B.H);
  return out;
}
let lcdBoxDrag = null;
window.addEventListener('pointerdown', ev => {
  if (ev.button !== 0 || ev.altKey || ev.shiftKey || ev.ctrlKey || ev.metaKey || !blockDesign()) return;
  const el = ev.target.closest?.('#blocks .block'); if (!el || ev.target.closest('.port,.af50-resize')) return;
  const n = model.nodes.find(x => x.id === el.id); if (!n?.afLcd) return;
  const p = point(ev), hit = lcdBoxes(n).find(b => p.x - n.x >= b.x && p.x - n.x <= b.x + b.w && p.y - n.y >= b.y && p.y - n.y <= b.y + b.h); if (!hit) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  if (selection?.type !== 'node' || selection.id !== n.id) select({ type: 'node', id: n.id });
  lcdBoxDrag = { id: n.id, key: hit.key, along: hit.side === 'l' || hit.side === 'r' ? 'y' : 'x', start: p, off0: n.afLcd.cnOff?.[hit.key] || 0, before: lcdDragSig(n), frame: 0 };
  const move = e => { e.preventDefault(); e.stopImmediatePropagation(); lcdBoxMove(e); }, up = e => { e.stopImmediatePropagation(); window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); lcdBoxEnd(); };
  window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
}, true);
const lcdDragSig = n => JSON.stringify([n.afLcd.cnOff || {}, n.afLcd.bl?.rel, n.afLcd.bl2?.rel]);
/** LM12b: a backlight module goes wherever it is dragged — to the nearest edge that is not the IC edge, centred on the pointer. */
function lcdBluFree(n, d, p) {
  const b = +d.key.slice(3), key = b ? 'bl2' : 'bl', a = n.afLcd, z0 = lcdGeom(n), P = z0.panel, cx = n.x + P.x + P.w / 2, cy = n.y + P.y + P.h / 2;
  const score = { r: (p.x - cx) / (P.w / 2), l: (cx - p.x) / (P.w / 2), b: (p.y - cy) / (P.h / 2), t: (cy - p.y) / (P.h / 2) };
  const side = ['l', 't', 'r', 'b'].filter(s => s !== a.side).sort((x, y) => score[y] - score[x])[0], rel = (LCD_SIDES.indexOf(side) - LCD_SIDES.indexOf(a.side) + 4) % 4;
  a[key] = { ...a[key], rel }; a.cnOff = { ...a.cnOff }; delete a.cnOff[d.key]; lcdLayout(n);
  const z = lcdGeom(n), B = (z.blus || []).find(x => x.b === b); if (!B) return;
  const g = typeof ggSize === 'function' && model.afGrid?.enabled ? ggSize() : 10, along = side === 'l' || side === 'r' ? p.y - n.y - z.panel.y : p.x - n.x - z.panel.x, off = Math.round((along - (B.top + B.H / 2)) / g) * g;
  if (off) n.afLcd.cnOff = { ...n.afLcd.cnOff, [d.key]: off }; lcdLayout(n); // (lcdLayout re-cleans afLcd: use the node's current object)
}
function lcdBoxMove(e) {
  const d = lcdBoxDrag; if (!d) return; const n = model.nodes.find(x => x.id === d.id); if (!n?.afLcd) return;
  const g = typeof ggSize === 'function' && model.afGrid?.enabled ? ggSize() : 10, p = point(e), c0 = lcdGeom(n).panel, sig = lcdDragSig(n);
  if (d.key.startsWith('blu')) lcdBluFree(n, d, p); // a backlight module moves freely (any edge but the IC edge)
  else { const off = Math.round((d.off0 + p[d.along] - d.start[d.along]) / g) * g; if ((n.afLcd.cnOff[d.key] || 0) === off) return; n.afLcd.cnOff = { ...n.afLcd.cnOff, [d.key]: off }; if (!off) delete n.afLcd.cnOff[d.key]; lcdLayout(n); }
  if (lcdDragSig(n) === sig) return;
  // keep the glass where it is while the box grows the module on one side
  const c1 = lcdGeom(n).panel; n.x += c0.x - c1.x; n.y += c0.y - c1.y;
  if (!d.frame) d.frame = requestAnimationFrame(() => { d.frame = 0; render(); });
}
function lcdBoxEnd() {
  const d = lcdBoxDrag; lcdBoxDrag = null; if (!d) return; if (d.frame) cancelAnimationFrame(d.frame);
  const n = model.nodes.find(x => x.id === d.id); if (!n) return; render();
  if (lcdDragSig(n) === d.before) return;
  commit(); if (!model.nodes.includes(n)) return; inspector();
  notify(T('已移動連接器位置；「還原對齊 IC」可放回原位。', 'Connector moved; "Align with the ICs" puts it back.'));
}
lcdPanelSteps.push(function cnOffPanel(n, root) {
  const off = n.afLcd.cnOff || {}; if (!Object.keys(off).length) return;
  const body = root.querySelector('[data-lcd-group="fpc"] > .af50-gbody') || root, b = document.createElement('button'); b.type = 'button'; b.className = 'af24-flip af50-auto af50-realign';
  b.textContent = T('連接器還原對齊 IC', 'Align the connectors with the ICs');
  b.onclick = () => lcdApply(n, { cnOff: {} }, T('連接器已對齊 IC。', 'Connectors aligned with the ICs.')); body.append(b);
});
window.afLcd.boxes = lcdBoxes;
