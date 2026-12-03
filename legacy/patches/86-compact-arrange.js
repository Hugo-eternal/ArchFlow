/**
 * @patch SF9
 * @title 緊湊排列：方塊的上下左右順序與連線不變，把方塊之間的空白縮到線名與接腳名稱需要的最小值（一個復原步驟）
 * @layer engine
 */
// User request 2026-12-02 ("my blocks take a lot of room"). Measured: blocks cover only 35–36% of the drawing; the rest
// is the blank between them, and "Compact blocks" (afCompact) shrinks blocks without moving them, so the drawing stays
// as wide. This squeezes the blank instead: along x (then y) the bands that no block or text box covers are shrunk to
// max(60 px across / 40 px down, the widest wire name / outside pin name inside that band + 24 px), rounded to the grid. The map is monotone
// and rigid inside every covered band, so blocks keep their order, never overlap and keep their size; junctions, text
// boxes and hand-routed wires follow the same map (orthogonal routes stay orthogonal); a route that no longer fits is
// routed again; area frames (with their name tab) count as boxes, so they move rigidly with their blocks and keep their
// size and room for the tab. Ports and wires are untouched. Text boxes move with their text (CR6).
const ARRANGE_MIN = { x: 60, y: 40 }, ARRANGE_PAD = 24, ARRANGE_TAB = 16; // y: wire names on vertical wires sit beside the wire
function arrangeGrid() { return model.afGrid?.enabled ? Number(model.afGrid.size) || 10 : 10; }
/** Screen rect → diagram rect. */
function arrangeRect(el) { const v = document.getElementById('view').getBoundingClientRect(), r = el.getBoundingClientRect(), z = camera.z || 1;
  return { x: (r.left - v.left - camera.x) / z, y: (r.top - v.top - camera.y) / z, w: r.width / z, h: r.height / z }; }
/** What must not move apart: blocks (their model size) and text boxes (their drawn size at their model position; the
 *  width of the text itself, not of the box, so a wide description box does not block closing up underneath it). */
function arrangeBoxes() {
  const out = model.nodes.map(n => { const s = size(n); return { x: n.x, y: n.y, w: s.w, h: s.h }; });
  for (const t of model.texts || []) { const el = document.querySelector('.free-text[data-text-id="' + CSS.escape(t.id) + '"]'); if (!el) continue; const r = arrangeRect(el), c = el.querySelector('.free-text-content') || el;
    const rg = document.createRange(); rg.selectNodeContents(c); const tw = rg.getBoundingClientRect().width / (camera.z || 1), dx = (rg.getBoundingClientRect().left - el.getBoundingClientRect().left) / (camera.z || 1);
    out.push({ ...(tw > 0 ? { x: t.x + dx, y: t.y, w: Math.min(r.w, tw), h: r.h, dx } : { x: t.x, y: t.y, w: r.w, h: r.h, dx: 0 }), text: true, id: t.id }); }
  for (const f of model.afFrames || []) out.push({ x: f.x, y: f.y - ARRANGE_TAB, w: f.w, h: f.h + ARRANGE_TAB }); // the frame and its name tab
  return out;
}
/** Text that lives in the blank between blocks: wire names and pin names drawn outside their block. */
function arrangeLabels() { return [...document.querySelectorAll('#edges .netlabel, #world .port[data-af-pos=outside] .pinname')].filter(el => el.getClientRects().length).map(arrangeRect); }
/** A monotone map for one axis (lo 'x' / len 'w', or 'y' / 'h'); the first covered band stays where it is. */
function arrangeAxis(boxes, labels, lo, len, g) {
  const iv = boxes.map(b => [b[lo], b[lo] + b[len]]).sort((a, b) => a[0] - b[0]), seg = [];
  for (const [a, b] of iv) { const last = seg[seg.length - 1]; if (last && a <= last[1]) last[1] = Math.max(last[1], b); else seg.push([a, b]); }
  const min = Math.ceil(ARRANGE_MIN[lo] / g) * g, cuts = [];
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
/** One squeeze with the current drawing; returns the px removed [x, y] (0, 0 when there is nothing to remove). */
function arrangePass(g) {
  drawEdges(); const boxes = arrangeBoxes(), labels = arrangeLabels();
  // across, a text box only holds blocks apart when it sits beside them (a heading above them does not)
  const solid = boxes.filter(b => !b.text), beside = b => !b.text || solid.some(o => b.y < o.y + o.h && o.y < b.y + b.h);
  const fx = arrangeAxis(boxes.filter(beside), labels, 'x', 'w', g), fy = arrangeAxis(boxes, labels, 'y', 'h', g);
  if (!fx.cut && !fy.cut) return [0, 0];
  const P = (x, y) => [Math.round(fx(x)), Math.round(fy(y))];
  for (const n of model.nodes) [n.x, n.y] = P(n.x, n.y);
  // CR6: a text box moves with its text (centred or right-aligned text starts dx inside the box), not with the box's
  // left edge, which can lie in a squeezed blank and moved less — the text then ended up beyond the next block
  const dxOf = new Map(boxes.filter(b => b.text).map(b => [b.id, b.dx || 0]));
  for (const t of model.texts || []) { const d = dxOf.get(t.id) || 0; t.x = Math.round(fx(t.x + d) - d); t.y = Math.round(fy(t.y)); }
  for (const j of model.junctions || []) [j.x, j.y] = P(j.x, j.y);
  for (const f of model.afFrames || []) [f.x, f.y] = P(f.x, f.y); // rigid: a frame covers its whole band
  for (const e of model.edges) { delete e.afCleanRoute; if (Array.isArray(e.manual)) e.manual = e.manual.map(q => Array.isArray(q) ? P(q[0], q[1]) : { ...q, x: P(q.x, q.y)[0], y: P(q.x, q.y)[1] }); }
  render(); return [fx.cut, fy.cut];
}
/** Squeeze the blank; returns the px removed [x, y], or null when nothing changed or the engine refused. Wire names are
 *  placed again after a squeeze, which can open another cut, so it repeats (at most 3 passes) — still one undo step. */
function compactArrange() {
  if (!blockDesign() || !model.nodes.length) return null;
  const g = arrangeGrid(), was = arrangeExtent(), top = past[past.length - 1], cut = [0, 0];
  for (let i = 0; i < 3; i++) { const c = arrangePass(g); if (!c[0] && !c[1]) break; cut[0] += c[0]; cut[1] += c[1]; }
  if (!cut[0] && !cut[1]) { notify(tr('方塊之間已經是最小間距。', 'The blocks are already as close as their wire names allow.')); return null; }
  drawEdges();
  let again = 0; for (const e of model.edges) { const r = routes.get(e.id); if (e.manual && r && !r.valid) { e.manual = null; again++; } } if (again) drawEdges();
  commit(); if (past[past.length - 1] === top) return null; // refused: the engine restored the drawing and said why
  try { window.afSlide?.draw?.(); } catch (e) {}
  const now = arrangeExtent();
  notify(tr(`已緊湊排列：圖面 ${was[0]} × ${was[1]} → ${now[0]} × ${now[1]} px` + (again ? `，${again} 條線重新配線` : '') + '（可復原）。',
    `Arranged compactly: ${was[0]} × ${was[1]} → ${now[0]} × ${now[1]} px` + (again ? `; ${again} wire(s) re-routed` : '') + ' (undo available).'));
  return cut;
}
window.afArrange = { compact: compactArrange, extent: arrangeExtent };
