/**
 * @patch AX1
 * @title 同一接腳出去的線共用主幹時，在分岔處畫實心圓（畫面與匯出圖片都有）；交叉處不畫
 * @layer engine
 */
// AX1 (user 2026-12-12, docs/arch-design-directions.md): wires from the same pin share a trunk (RT4b), but only
// model.junctions got a dot (drawJunctions L353), so a split read like a crossing, or like a connection to the
// pin next to it (starter power tree: 5V0 splits right beside the LDO's VIN pin). The help text says a filled
// dot means connected.
// Wires that share an end (the same pin or junction) form a net. The union of a net's drawn segments, split at
// the nets' own corners, is a small graph; a point where three or more distinct pieces meet is a split and gets
// a dot in the wire's colour. Two wires of a net crossing in the middle of both segments make no corner there,
// so no dot. Pins and user junctions are skipped (they have their own marks). Display only: nothing is saved,
// and the dot is drawn into #edges, so exports (baseSvgExport copies #edges) have it too.
/** Wires that share an end (the same pin or junction), grouped: [[{e, ps}, …], …] (ps: the drawn path). */
function netMembers(edges, pathOf) {
  const key = (a) => [a.node && a.port ? 'p:' + a.node + '/' + a.port : null, a.junction ? 'j:' + a.junction : null].filter(Boolean);
  const parent = new Map(), find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  const add = (x) => { if (!parent.has(x)) parent.set(x, x); return x; };
  for (const e of edges) { add('e:' + e.id); for (const k of [...key(e.a), ...key(e.b)]) parent.set(find('e:' + e.id), find(add(k))); }
  const nets = new Map();
  for (const e of edges) { const ps = pathOf(e); if (!ps || ps.length < 2) continue; const r = find('e:' + e.id); if (!nets.has(r)) nets.set(r, []); nets.get(r).push({ e, ps }); }
  return [...nets.values()];
}
const netQ = (v) => Math.round(v * 2) / 2, netKey = (p) => netQ(p.x) + ',' + netQ(p.y);
/** The members' segments cut at every corner of the group: { verts, ends, per: [Set of pieces per member] }.
 *  A piece is 'x1,y1|x2,y2' (left/top end first), so pieces two wires both draw compare equal. */
function netPieces(members) {
  const verts = new Map(), ends = new Set();
  for (const { ps } of members) { for (const p of ps) verts.set(netKey(p), { x: netQ(p.x), y: netQ(p.y) }); ends.add(netKey(ps[0])); ends.add(netKey(ps.at(-1))); }
  const vs = [...verts.values()], per = [];
  for (const { ps } of members) {
    const pieces = new Set(); per.push(pieces);
    for (let i = 1; i < ps.length; i++) {
      const a = { x: netQ(ps[i - 1].x), y: netQ(ps[i - 1].y) }, b = { x: netQ(ps[i].x), y: netQ(ps[i].y) }; if (a.x === b.x && a.y === b.y) continue;
      const h = a.y === b.y, v = a.x === b.x; if (!h && !v) continue;              // orthogonal wires only
      const lo = h ? Math.min(a.x, b.x) : Math.min(a.y, b.y), hi = h ? Math.max(a.x, b.x) : Math.max(a.y, b.y);
      const cuts = vs.filter((p) => h ? p.y === a.y && p.x > lo && p.x < hi : p.x === a.x && p.y > lo && p.y < hi).map((p) => h ? p.x : p.y);
      const stops = [lo, ...cuts.sort((m, n) => m - n), hi];
      for (let k = 1; k < stops.length; k++) pieces.add(h ? stops[k - 1] + ',' + a.y + '|' + stops[k] + ',' + a.y : a.x + ',' + stops[k - 1] + '|' + a.x + ',' + stops[k]);
    }
  }
  return { verts, ends, per };
}
function netSplitPoints(edges, pathOf) {
  const out = [];
  for (const members of netMembers(edges, pathOf)) {
    if (members.length < 2) continue;
    const { verts, ends, per } = netPieces(members), pieces = new Set(per.flatMap((s) => [...s]));
    const degree = new Map();
    for (const s of pieces) for (const end of s.split('|')) degree.set(end, (degree.get(end) || 0) + 1);
    for (const [k, d] of degree) if (d >= 3 && !ends.has(k)) out.push({ ...verts.get(k), edges: members.map((m) => m.e.id) });
  }
  return out;
}
function drawNetSplits() {
  const group = document.getElementById('edges'); if (!group || isSchedule()) return;
  const wires = [...group.querySelectorAll('path.wire')], byId = new Map(model.edges.map((e, i) => [e.id, wires[i]]));
  const junctions = new Set((model.junctions || []).map((j) => Math.round(j.x * 2) / 2 + ',' + Math.round(j.y * 2) / 2));
  const NS = 'http://www.w3.org/2000/svg';
  for (const s of netSplitPoints(model.edges, (e) => routes.get(e.id)?.ps)) {
    if (junctions.has(s.x + ',' + s.y)) continue;
    const paths = s.edges.map((id) => byId.get(id)).filter(Boolean), dim = (p) => p.style.opacity !== '' && +p.style.opacity < 1, lead = paths.find((p) => !dim(p)) || paths[0];
    const colour = (lead && (getComputedStyle(lead).stroke || lead.getAttribute('stroke'))) || '#334f69';
    const dot = document.createElementNS(NS, 'circle');
    for (const [k, v] of Object.entries({ cx: s.x, cy: s.y, r: 4, class: 'v2f-split', 'data-edges': s.edges.join(' '), fill: colour, stroke: '#ffffff', 'stroke-width': 1.2, 'pointer-events': 'none' })) dot.setAttribute(k, v);
    if (paths.length && paths.every(dim)) dot.style.opacity = '.3';  // the view fades this whole net
    group.append(dot);
  }
}
afDrawPost.push(function netSplitStep(r) { drawNetSplits(); return r; });
window.afNetSplits = { points: () => netSplitPoints(model.edges, (e) => routes.get(e.id)?.ps), dots: () => [...document.querySelectorAll('#edges circle.v2f-split')].map((c) => ({ x: +c.getAttribute('cx'), y: +c.getAttribute('cy'), fill: c.getAttribute('fill') })) };
