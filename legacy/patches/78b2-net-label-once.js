/**
 * @patch AX2
 * @title 同一網路（共用接腳或接點）裡同名的線只標一次名稱，放在共用主幹上
 * @layer engine
 */
// AX2 (user 2026-12-12, docs/arch-design-directions.md): wires from the same pin share a trunk (RT4b) and each
// drew its own name, so the car template showed VBAT twice and 3V3 twice, side by side on the same line.
// Wires of one net (netMembers, patch AX1) whose automatic names read the same are labelled once: the first
// wire's name stays, moved to the middle of the longest straight run all of them draw (the trunk) when the run
// is long enough for it, and the others are not drawn. Different names, names placed by hand (afLabelMark) or by
// the organizer (afUnifiedLabel, labelFixed in AX3) are not moved. Runs before AX3 (78c), which then keeps the
// remaining name off blocks. Display only; exports copy #edges.
// AQ10: names the organizer placed repeat too (逐條改善 on the car template showed VBAT three times): they are
// de-duplicated like automatic ones, keeping an organizer-placed name where it is; names placed by hand still count
// as their own and are never removed.
function trunkRun(per) {
  if (!per.length) return null;
  const shared = [...per[0]].filter((p) => per.every((s) => s.has(p)));
  // merge collinear touching pieces into runs
  const parse = (k) => k.split('|').map((c) => c.split(',').map(Number)), runs = [];
  for (const k of shared) {
    const [[x1, y1], [x2, y2]] = parse(k), h = y1 === y2;
    const run = runs.find((r) => r.h === h && (h ? r.y === y1 && (r.b === x1 || r.a === x2) : r.x === x1 && (r.b === y1 || r.a === y2)));
    if (run) { if (h) { run.a = Math.min(run.a, x1); run.b = Math.max(run.b, x2); } else { run.a = Math.min(run.a, y1); run.b = Math.max(run.b, y2); } }
    else runs.push(h ? { h, y: y1, a: x1, b: x2 } : { h, x: x1, a: y1, b: y2 });
  }
  // a run can join another one later in the list: merge until stable
  for (let changed = true; changed;) {
    changed = false;
    for (const r of runs) for (const o of runs) if (r !== o && r.h === o.h && (r.h ? r.y === o.y : r.x === o.x) && (r.b === o.a || o.b === r.a)) { r.a = Math.min(r.a, o.a); r.b = Math.max(r.b, o.b); runs.splice(runs.indexOf(o), 1); changed = true; break; }
  }
  return runs.sort((m, n) => (n.b - n.a) - (m.b - m.a) || (n.h - m.h))[0] || null;
}
let netLabelDups = [];   // wires whose repeated name was not drawn (last drawing)
function labelNetsOnce() {
  netLabelDups = [];
  if (isSchedule()) return;
  const group = document.getElementById('edges'); if (!group) return;
  const els = new Map([...group.querySelectorAll('text.netlabel[data-edge-id]')].map((el) => [el.dataset.edgeId, el]));
  for (const members of netMembers(model.edges, (e) => routes.get(e.id)?.ps)) {
    if (members.length < 2) continue;
    const byText = new Map();
    for (const m of members) {
      const el = els.get(m.e.id), text = el?.textContent.trim(); if (!text || m.e.afLabelMark) continue;
      if (!byText.has(text)) byText.set(text, []); byText.get(text).push(m);
    }
    for (const same of byText.values()) {
      if (same.length < 2) continue;
      const first = same.find((m) => labelFixed(m.e)); if (first) same.splice(same.indexOf(first), 1), same.unshift(first);
      const keep = els.get(same[0].e.id);
      // removed, not hidden: the export measures the labels on screen, and a display:none label measures as the
      // screen's corner, which stretched the exported image (templates.slide)
      for (const m of same.slice(1)) { els.get(m.e.id).remove(); netLabelDups.push(m.e.id); }
      if (labelFixed(same[0].e)) continue; // the organizer's place stays
      const run = trunkRun(netPieces(same).per), size = same[0].e.afLabelSize || 14, w = keep.getBBox().width;
      if (!run || run.b - run.a < (run.h ? w + 16 : size + 16)) continue;
      const mid = (run.a + run.b) / 2;
      if (run.h) { keep.setAttribute('x', mid); keep.setAttribute('y', run.y - 7); keep.setAttribute('text-anchor', 'middle'); }
      else { keep.setAttribute('x', run.x + 8); keep.setAttribute('y', mid + size * 0.35); keep.setAttribute('text-anchor', 'start'); }
      keep.dataset.afTrunk = '1';
    }
  }
}
afDrawPost.push(function netLabelOnceStep(r) { labelNetsOnce(); return r; });
window.afNetLabels = { hidden: () => [...netLabelDups] };
