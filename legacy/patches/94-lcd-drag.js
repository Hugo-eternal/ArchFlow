/**
 * @patch LM9b
 * @title LCD 模組的連接器與背光模塊可沿玻璃邊拖曳（預設對齊 IC，可還原對齊）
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
  lcdBoxDrag = { id: n.id, key: hit.key, along: hit.side === 'l' || hit.side === 'r' ? 'y' : 'x', start: p, off0: n.afLcd.cnOff?.[hit.key] || 0, before: JSON.stringify(n.afLcd.cnOff || {}), frame: 0 };
  const move = e => { e.preventDefault(); e.stopImmediatePropagation(); lcdBoxMove(e); }, up = e => { e.stopImmediatePropagation(); window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); lcdBoxEnd(); };
  window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
}, true);
function lcdBoxMove(e) {
  const d = lcdBoxDrag; if (!d) return; const n = model.nodes.find(x => x.id === d.id); if (!n?.afLcd) return;
  const g = typeof ggSize === 'function' && model.afGrid?.enabled ? ggSize() : 10, p = point(e), off = Math.round((d.off0 + p[d.along] - d.start[d.along]) / g) * g;
  if ((n.afLcd.cnOff[d.key] || 0) === off) return;
  n.afLcd.cnOff = { ...n.afLcd.cnOff, [d.key]: off }; if (!off) delete n.afLcd.cnOff[d.key];
  // keep the glass where it is while the box grows the module on one side
  const c0 = lcdGeom(n).panel; lcdLayout(n); const c1 = lcdGeom(n).panel; n.x += c0.x - c1.x; n.y += c0.y - c1.y;
  if (!d.frame) d.frame = requestAnimationFrame(() => { d.frame = 0; render(); });
}
function lcdBoxEnd() {
  const d = lcdBoxDrag; lcdBoxDrag = null; if (!d) return; if (d.frame) cancelAnimationFrame(d.frame);
  const n = model.nodes.find(x => x.id === d.id); if (!n) return; render();
  if (JSON.stringify(n.afLcd.cnOff || {}) === d.before) return;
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
