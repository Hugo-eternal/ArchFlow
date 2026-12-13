/**
 * @patch AX3
 * @title 自動放置的線路名稱避開方塊與其他線路名稱（在自己的線上找空位）；圖面檢查列出仍被遮住的名稱
 * @layer engine
 */
// AX3 (user 2026-12-12, docs/arch-design-directions.md): an automatic wire name sits at the middle of the wire's
// longest segment (drawEdges L301) whatever is there, so on the starter power tree the second 5V0 was half under
// the LDO block. After the labels are drawn, an automatic name (no manual position afLabelMark, no organize
// position afUnifiedLabel) that overlaps a block or another name moves to the nearest free spot on its own wire:
// the middle, a third or two thirds of each segment long enough to hold it, on either side. When no spot is free
// it takes the one that overlaps least; a spot outside the drawing (blocks and wires) counts as overlap, so a name
// does not make the picture bigger when it can stay inside. Names placed by hand stay put and count as taken; names placed by
// the organizer too, unless they lie on a block (VA4).
// Display only (nothing saved); the exported image copies #edges, so it shows the same positions.
/** Hidden by the pin-name dedupe (visibility) or by AX2 (one name per net) — not drawn, so not in the way. */
function labelShown(el) { return el.getAttribute('visibility') !== 'hidden' && el.style.display !== 'none'; }
function labelBox(el) { try { const b = el.getBBox(); return b.width ? { l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height } : null; } catch (e) { return null; } }
function boxOverlap(a, b) { const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); return w > 0 && h > 0 ? w * h : 0; }
function labelFixed(e) {
  if (e.afLabelMark) return true;
  const l = e.afUnifiedLabel; if (!l) return false;
  return l.signature === JSON.stringify(simplify(routes.get(e.id)?.ps || []));
}
function labelBlockBoxes() {
  return model.nodes.map((n) => { const s = size(n); return { l: n.x - 2, t: n.y - 2, r: n.x + s.w + 2, b: n.y + s.h + 2 }; });
}
function labelCost(box, blocks, others, bounds, wires = []) {
  let c = 0; for (const b of blocks) c += boxOverlap(box, b) * 4; for (const o of others) c += boxOverlap(box, o);
  if (wires.length) { const ink = labelInk(box); for (const w of wires) c += boxOverlap(ink, w) * 2; }   // AQ15: another net's wire through the name
  // outside the drawing (blocks and wires) the name would make the picture bigger: on a slide at 1:1 that can push the
  // drawing past the frame (templates.slide), so it counts like overlapping another name
  if (bounds) c += (box.r - box.l) * (box.b - box.t) - boxOverlap(box, bounds);
  return c;
}
/** AQ15 (user 2026-12-13: as suggested): a name on another net's wire (PWM over 3V3, AVDD…VGL each touching the wire
 *  above, on the car template as created) read as that wire's name. Every wire segment is a thin box (the stroke and
 *  1 unit around it) with its net: wires joined at a pin or junction (78b netMembers) or with the same name. */
function labelWireBoxes() {
  const net = new Map();
  netMembers(model.edges, (e) => routes.get(e.id)?.ps || [{}, {}]).forEach((ms, i) => { for (const m of ms) net.set(m.e.id, i); });
  const out = [];
  for (const e of model.edges) {
    const ps = simplify(routes.get(e.id)?.ps || []), n = net.get(e.id), name = (e.name || '').trim().toLowerCase();
    const d = (+(e.afLineFormat?.width || styles[e.kind]?.width || 2)) / 2 + 1;   // half the stroke and 1 unit
    for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], b = ps[i]; out.push({ l: Math.min(a.x, b.x) - d, t: Math.min(a.y, b.y) - d, r: Math.max(a.x, b.x) + d, b: Math.max(a.y, b.y) + d, id: e.id, net: n, name }); }
  }
  return out;
}
/** The letters' part of a name's box: the text box holds the font's whole line height (CJK fonts leave room above
 *  capitals: their top is about 0.3 of the box down), so a name between two wires 20 apart that it does not touch
 *  counted as on the wire above. */
function labelInk(box) { const h = box.b - box.t; return { l: box.l, r: box.r, t: box.t + h * 0.3, b: box.b - h * 0.18 }; }
/** The segments of wires on other nets than e. */
function labelForeignWires(e, wires) {
  const own = wires.find((w) => w.id === e.id), name = (e.name || '').trim().toLowerCase();
  return wires.filter((w) => w.id !== e.id && !(own && w.net === own.net) && !(name && w.name === name));
}
function labelBounds(blocks) {
  const xs = [], ys = [];
  for (const b of blocks) { xs.push(b.l, b.r); ys.push(b.t, b.b); }
  for (const r of routes.values()) for (const p of r.ps || []) { xs.push(p.x); ys.push(p.y); }
  return xs.length ? { l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) } : null;
}
function avoidLabels() {
  if (isSchedule()) return;
  const group = document.getElementById('edges'); if (!group) return;
  const els = [...group.querySelectorAll('text.netlabel[data-edge-id]')].filter(labelShown);
  if (!els.length) return;
  const byId = new Map(model.edges.map((e) => [e.id, e])), blocks = labelBlockBoxes(), bounds = labelBounds(blocks), wires = labelWireBoxes();
  const boxes = new Map(els.map((el) => [el, labelBox(el)]));
  for (const el of els) {
    const e = byId.get(el.dataset.edgeId); if (!e || e.afLabelMark) continue;
    const own = boxes.get(el); if (!own) continue;
    const others = els.filter((x) => x !== el).map((x) => boxes.get(x)).filter(Boolean), foreign = labelForeignWires(e, wires);
    if (!labelCost(own, blocks, others, null, foreign)) continue;
    // VA4: a name the organizer placed stays unless it lies on a block (its spot was chosen against the organizer's own
    // estimate of the name; on the car template AVEE ended on PMIC's edge). Moved, its leader line no longer applies.
    const unified = labelFixed(e); if (unified && !labelCost(own, blocks, [])) continue;
    const ps = simplify(routes.get(e.id)?.ps || []); if (ps.length < 2) continue;
    const size = e.afLabelSize || 14, w = own.r - own.l, ox = (own.l + own.r) / 2, oy = (own.t + own.b) / 2;
    const keep = { x: el.getAttribute('x'), y: el.getAttribute('y'), anchor: el.getAttribute('text-anchor') };
    const cands = [];
    for (let i = 1; i < ps.length; i++) {
      const a = ps[i - 1], b = ps[i], h = a.y === b.y, len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (len < (h ? w + 16 : size + 16)) continue;
      for (const f of [0.5, 1 / 3, 2 / 3]) {
        const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
        if (h) cands.push({ x, y: y - 7, anchor: 'middle' }, { x, y: y + size * 0.8 + 6, anchor: 'middle' });
        else cands.push({ x: x + 8, y: y + size * 0.35, anchor: 'start' }, { x: x - 8, y: y + size * 0.35, anchor: 'end' });
      }
    }
    let best = null;
    for (const c of cands) {
      el.setAttribute('x', c.x); el.setAttribute('y', c.y); el.setAttribute('text-anchor', c.anchor);
      const box = labelBox(el); if (!box) continue;
      const cost = labelCost(box, blocks, others, bounds, foreign), dist = Math.hypot((box.l + box.r) / 2 - ox, (box.t + box.b) / 2 - oy);
      if (!best || cost < best.cost || (cost === best.cost && dist < best.dist)) best = { ...c, box, cost, dist };
    }
    if (best && best.cost < labelCost(own, blocks, others, bounds, foreign)) {
      el.setAttribute('x', best.x); el.setAttribute('y', best.y); el.setAttribute('text-anchor', best.anchor); boxes.set(el, best.box);
      el.dataset.afMoved = '1';
      if (unified && el.previousElementSibling?.classList.contains('ui-leader')) el.previousElementSibling.remove();
    } else { el.setAttribute('x', keep.x); el.setAttribute('y', keep.y); if (keep.anchor) el.setAttribute('text-anchor', keep.anchor); }
  }
}
/** Wire names (shown) that still overlap a block: listed by the diagram check (patch N8). */
function coveredLabels() {
  if (isSchedule()) return [];
  const blocks = labelBlockBoxes(), out = [];
  for (const el of document.querySelectorAll('#edges text.netlabel[data-edge-id]')) {
    if (!labelShown(el)) continue;
    const box = labelBox(el); if (box && blocks.some((b) => boxOverlap(box, b) > 4)) out.push(el.dataset.edgeId);
  }
  return out;
}
/** AQ15: wire names (shown) that still lie on another net's wire: listed by the diagram check. */
function labelsOnWires() {
  if (isSchedule()) return [];
  const wires = labelWireBoxes(), out = [];
  for (const el of document.querySelectorAll('#edges text.netlabel[data-edge-id]')) {
    if (!labelShown(el)) continue;
    const e = model.edges.find((x) => x.id === el.dataset.edgeId), box = labelBox(el); if (!e || !box) continue;
    const ink = labelInk(box); if (labelForeignWires(e, wires).some((w) => boxOverlap(ink, w) > 8)) out.push(e.id);
  }
  return out;
}
afDrawPost.push(function labelAvoidStep(r) { avoidLabels(); return r; });
window.afLabelAvoid = { run: avoidLabels, covered: coveredLabels, onWires: labelsOnWires };
