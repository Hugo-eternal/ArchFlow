/**
 * @patch SF9
 * @title 緊湊排列：方塊的上下左右順序與連線不變，把方塊之間的空白縮到線名與接腳名稱需要的最小值（一個復原步驟）
 * @layer engine
 */
// User request 2026-12-02 ("my blocks take a lot of room"). Measured: blocks cover only 35–36% of the drawing; the rest
// is the blank between them, and "Compact blocks" (afCompact) shrinks blocks without moving them, so the drawing stays
// as wide. This squeezes the blank instead: along x (then y) the bands that no block or text box covers are shrunk to
// max(60 px, the widest wire name / outside pin name inside that band + 24 px), rounded to the grid. The map is monotone
// and rigid inside every covered band, so blocks keep their order, never overlap and keep their size; junctions, text
// boxes and hand-routed wires follow the same map (orthogonal routes stay orthogonal); a route that no longer fits is
// routed again; area frames are refitted to their blocks (afFrames.refitAfterLayout). Ports and wires are untouched.
const ARRANGE_MIN = 60, ARRANGE_PAD = 24;
function arrangeGrid() { return model.afGrid?.enabled ? Number(model.afGrid.size) || 10 : 10; }
/** Screen rect → diagram rect. */
function arrangeRect(el) { const v = document.getElementById('view').getBoundingClientRect(), r = el.getBoundingClientRect(), z = camera.z || 1;
  return { x: (r.left - v.left - camera.x) / z, y: (r.top - v.top - camera.y) / z, w: r.width / z, h: r.height / z }; }
/** What must not move apart: blocks (their model size) and text boxes (their drawn size at their model position). */
function arrangeBoxes() {
  const out = model.nodes.map(n => { const s = size(n); return { x: n.x, y: n.y, w: s.w, h: s.h }; });
  for (const t of model.texts || []) { const el = document.querySelector('.free-text[data-text-id="' + CSS.escape(t.id) + '"]'); if (!el) continue; const r = arrangeRect(el); out.push({ x: t.x, y: t.y, w: r.w, h: r.h }); }
  return out;
}
/** Text that lives in the blank between blocks: wire names and pin names drawn outside their block. */
function arrangeLabels() { return [...document.querySelectorAll('#edges .netlabel, #world .port[data-af-pos=outside] .pinname')].filter(el => el.getClientRects().length).map(arrangeRect); }
/** A monotone map for one axis (lo 'x' / len 'w', or 'y' / 'h'); the first covered band stays where it is. */
function arrangeAxis(boxes, labels, lo, len, g) {
  const iv = boxes.map(b => [b[lo], b[lo] + b[len]]).sort((a, b) => a[0] - b[0]), seg = [];
  for (const [a, b] of iv) { const last = seg[seg.length - 1]; if (last && a <= last[1]) last[1] = Math.max(last[1], b); else seg.push([a, b]); }
  const min = Math.ceil(ARRANGE_MIN / g) * g, cuts = [];
  for (let i = 1; i < seg.length; i++) {
    const s = seg[i - 1][1], e = seg[i][0], L = e - s; let need = min;
    for (const l of labels) { const c = l[lo] + l[len] / 2; if (c > s && c < e) need = Math.max(need, l[len] + ARRANGE_PAD); }
    const cut = Math.floor((L - need) / g) * g; // a whole number of grid cells, so blocks stay on the grid
    if (cut > 0) cuts.push([s, e, cut]);
  }
  const map = v => { let d = 0; for (const [s, e, cut] of cuts) { if (v >= e) d += cut; else if (v > s) return v - d - (v - s) * cut / (e - s); else break; } return v - d; };
  map.cut = cuts.reduce((t, c) => t + c[2], 0); return map;
}
function arrangeExtent() { const b = arrangeBoxes(); if (!b.length) return [0, 0]; const x1 = Math.min(...b.map(r => r.x)), y1 = Math.min(...b.map(r => r.y));
  return [Math.round(Math.max(...b.map(r => r.x + r.w)) - x1), Math.round(Math.max(...b.map(r => r.y + r.h)) - y1)]; }
/** Squeeze the blank; returns the px removed [x, y], or null when nothing changed or the engine refused. */
function compactArrange() {
  if (!blockDesign() || !model.nodes.length) return null;
  drawEdges(); const before = JSON.parse(JSON.stringify(model)), g = arrangeGrid(), boxes = arrangeBoxes(), labels = arrangeLabels(), was = arrangeExtent();
  const fx = arrangeAxis(boxes, labels, 'x', 'w', g), fy = arrangeAxis(boxes, labels, 'y', 'h', g);
  if (!fx.cut && !fy.cut) { notify(tr('方塊之間已經是最小間距。', 'The blocks are already as close as their wire names allow.')); return null; }
  const P = (x, y) => [Math.round(fx(x)), Math.round(fy(y))];
  for (const n of model.nodes) [n.x, n.y] = P(n.x, n.y);
  for (const t of model.texts || []) [t.x, t.y] = P(t.x, t.y);
  for (const j of model.junctions || []) [j.x, j.y] = P(j.x, j.y);
  for (const e of model.edges) { delete e.afCleanRoute; if (Array.isArray(e.manual)) e.manual = e.manual.map(q => Array.isArray(q) ? P(q[0], q[1]) : { ...q, x: P(q.x, q.y)[0], y: P(q.x, q.y)[1] }); }
  try { window.afFrames?.refitAfterLayout?.(before); } catch (e) {}
  const top = past[past.length - 1]; render(); drawEdges();
  let again = 0; for (const e of model.edges) { const r = routes.get(e.id); if (e.manual && r && !r.valid) { e.manual = null; again++; } } if (again) drawEdges();
  commit(); if (past[past.length - 1] === top) return null; // refused: the engine restored the drawing and said why
  try { window.afSlide?.draw?.(); } catch (e) {}
  const now = arrangeExtent();
  notify(tr(`已緊湊排列：圖面 ${was[0]} × ${was[1]} → ${now[0]} × ${now[1]} px` + (again ? `，${again} 條線重新配線` : '') + '（可復原）。',
    `Arranged compactly: ${was[0]} × ${was[1]} → ${now[0]} × ${now[1]} px` + (again ? `; ${again} wire(s) re-routed` : '') + ' (undo available).'));
  return [fx.cut, fy.cut];
}
window.afArrange = { compact: compactArrange, extent: arrangeExtent };
