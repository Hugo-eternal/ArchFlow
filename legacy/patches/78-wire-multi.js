/**
 * @patch W2
 * @title 多條線符號：線路面板「線數」≥2 時在線中央畫斜線與數字（LVDS、Sync 這類），與線路類型無關，匯出圖片也有
 * @layer engine
 */
// The count is saved on the wire as `afLines` (absent = 1). The mark is drawn into #edges by an afDrawPost
// step, so it follows the wire, takes the wire's colour and is part of the exported SVG/PNG (baseSvgExport
// copies #edges). The panel field lives in mountWire (L2983) and calls window.afSetWireLines.
function wireLines(e) { const n = Math.round(+e?.afLines); return n >= 2 ? Math.min(99, n) : 1; }
function setWireLines(id, v) {
  const e = model.edges.find(x => x.id === id); if (!e) return false;
  const n = Math.max(1, Math.min(99, Math.round(+v) || 1)); if (wireLines(e) === n) return false;
  if (n >= 2) e.afLines = n; else delete e.afLines;
  drawEdges(); commit(); inspector(); return true;
}
/** Midpoint of a polyline by length, with the direction of the segment it falls on. */
function polyMid(ps) {
  const segs = []; let total = 0;
  for (let i = 1; i < ps.length; i++) { const dx = ps[i].x - ps[i - 1].x, dy = ps[i].y - ps[i - 1].y, l = Math.hypot(dx, dy); if (l > 0) { segs.push([ps[i - 1], dx, dy, l]); total += l; } }
  if (!segs.length) return null;
  let left = total / 2;
  for (const [a, dx, dy, l] of segs) { if (left <= l) return { x: a.x + dx * left / l, y: a.y + dy * left / l, ux: dx / l, uy: dy / l }; left -= l; }
  const [a, dx, dy, l] = segs.at(-1); return { x: a.x + dx, y: a.y + dy, ux: dx / l, uy: dy / l };
}
function drawWireMulti() {
  const group = document.getElementById('edges'); if (!group || isSchedule()) return;
  const NS = 'http://www.w3.org/2000/svg', mk = (n, a) => { const x = document.createElementNS(NS, n); for (const k in a) x.setAttribute(k, a[k]); return x; };
  for (const e of model.edges) {
    const n = wireLines(e); if (n < 2) continue;
    const ps = routes.get(e.id)?.ps; const m = ps && polyMid(ps); if (!m) continue;
    // Slash leans like "/" (normal pointing up, or left on a vertical wire). The count goes below a horizontal
    // wire and left of a vertical one: the wire's name label sits above / to the right (af15 netlabel).
    let nx = m.uy, ny = -m.ux; if (ny > 0 || (Math.abs(ny) < 1e-6 && nx > 0)) { nx = -nx; ny = -ny; }
    const colour = e.color || (styles[e.kind] || styles.signal).color, w = Math.max(1.4, Math.min(3, +(e.afLineFormat?.width || styles[e.kind]?.width || 2)));
    const sx = m.ux * 5 + nx * 7, sy = m.uy * 5 + ny * 7;
    const g = mk('g', { class: 'v2f-multi', 'data-edge-id': e.id, 'pointer-events': 'none' });
    g.append(mk('path', { d: `M${(m.x - sx).toFixed(1)} ${(m.y - sy).toFixed(1)}L${(m.x + sx).toFixed(1)} ${(m.y + sy).toFixed(1)}`, stroke: colour, 'stroke-width': w, 'stroke-linecap': 'round', fill: 'none' }));
    const horiz = Math.abs(m.ux) >= Math.abs(m.uy), tx = horiz ? m.x + 8 * Math.sign(m.ux || 1) : m.x - 14, ty = horiz ? m.y + 19 : m.y + 4;
    const t = mk('text', { x: tx.toFixed(1), y: ty.toFixed(1), fill: colour, 'font-size': 12, 'font-weight': 600, 'text-anchor': 'middle', 'font-family': '"Source Han Sans TC", "Noto Sans CJK TC", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif' });
    t.textContent = String(n); g.append(t); group.append(g);
  }
}
afDrawPost.push(function wireMultiStep(r) { drawWireMulti(); return r; });
{ const css = document.createElement('style'); css.textContent = '#inspector .v2f-lines{display:flex;align-items:center;gap:8px;min-width:0}#inspector .v2f-lines-input{width:56px!important;flex:none}.v2f-lines-hint{font-size:11px;color:var(--af-muted,#6b7c8c);line-height:1.3}'; document.head.append(css); }
window.afSetWireLines = setWireLines;
window.afWireLines = { get: id => wireLines(model.edges.find(x => x.id === id)), set: setWireLines };
// FB1: validateDiagram rebuilds each edge, so the count was dropped when a project was opened or an autosave restored.
afValidatePost[afValidatePost.length] = function wireLinesStep(__r, raw) {
  if (raw && !raw.schedule && Array.isArray(raw.edges) && Array.isArray(__r?.edges)) {
    const byId = new Map(raw.edges.filter(x => x && x.id != null).map(x => [x.id, x]));
    for (const e of __r.edges) { const n = wireLines(byId.get(e.id)); if (n >= 2) e.afLines = n; }
  }
  return __r;
};
