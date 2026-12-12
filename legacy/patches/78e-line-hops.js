/**
 * @patch AX4
 * @title 選項「交叉處畫跳線」（線路顏色區，預設關）：兩條線交叉時橫線畫小半圓跳過，畫面與匯出都有，隨設計存檔
 * @layer engine
 */
// AX4 (user 2026-12-12, docs/arch-design-directions.md): a crossing and a joint differ only by the split dot
// (AX1). Some people read schematics with hops instead, so the design can turn them on (model.afLineHops,
// saved with the design, one undo step; default off). Where a horizontal segment crosses a vertical one inside
// both (not at a corner or an end), the horizontal wire's drawn path gets a small half circle over the other
// wire. Only the visible path (path.wire `d`) changes; the click area, the routes and the model stay as they
// are, and the exported image copies #edges, so it has the hops too.
const HOP_R = 5;
function lineHopsOn() { return !!model.afLineHops && !isSchedule(); }
function hopCrossings(edges, pathOf) {
  const segs = [];
  edges.forEach((e, k) => { const ps = pathOf(e) || []; for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], b = ps[i]; if (a.x === b.x && a.y === b.y) continue; segs.push({ k, i, a, b, h: a.y === b.y, v: a.x === b.x }); } });
  const out = new Map();   // edge index -> [{ i (segment), x, y }]
  for (const s of segs) if (s.h) for (const t of segs) {
    if (!t.v || t.k === s.k) continue;
    const x = t.a.x, y = s.a.y, l = Math.min(s.a.x, s.b.x), r = Math.max(s.a.x, s.b.x), top = Math.min(t.a.y, t.b.y), bot = Math.max(t.a.y, t.b.y);
    if (x > l + HOP_R && x < r - HOP_R && y > top && y < bot) { if (!out.has(s.k)) out.set(s.k, []); out.get(s.k).push({ i: s.i, x, y }); }
  }
  return out;
}
function hopPath(ps, hops) {
  let d = 'M' + ps[0].x + ',' + ps[0].y;
  for (let i = 1; i < ps.length; i++) {
    const a = ps[i - 1], b = ps[i], dir = Math.sign(b.x - a.x);
    const here = hops.filter((h) => h.i === i).sort((m, n) => (m.x - n.x) * dir);
    let last = null;
    for (const h of here) {
      if (last !== null && Math.abs(h.x - last) < 2 * HOP_R + 2) continue;   // too close to the previous hop
      d += ' L' + (h.x - dir * HOP_R) + ',' + a.y + ' A' + HOP_R + ',' + HOP_R + ' 0 0 ' + (dir > 0 ? 1 : 0) + ' ' + (h.x + dir * HOP_R) + ',' + a.y;
      last = h.x;
    }
    d += ' L' + b.x + ',' + b.y;
  }
  return d;
}
function drawLineHops() {
  if (!lineHopsOn()) return;
  const group = document.getElementById('edges'); if (!group) return;
  const wires = group.querySelectorAll('path.wire'); if (wires.length !== model.edges.length) return;
  for (const [k, hops] of hopCrossings(model.edges, (e) => routes.get(e.id)?.ps)) {
    const ps = routes.get(model.edges[k].id)?.ps; if (!ps) continue;
    wires[k].setAttribute('d', hopPath(ps, hops)); wires[k].classList.add('v2f-hopped');
  }
}
function setLineHops(on) {
  if (!!model.afLineHops === !!on) return false;
  if (on) model.afLineHops = true; else delete model.afLineHops;
  drawEdges(); commit(); return true;
}
function hopToggle() {
  const row = document.getElementById('v2fKindColors'); if (!row || row.querySelector('#v2fHops')) return;
  const l = document.createElement('label'); l.className = 'v2f-hop-row';
  const i = document.createElement('input'); i.type = 'checkbox'; i.id = 'v2fHops'; i.checked = !!model.afLineHops;
  i.addEventListener('change', () => setLineHops(i.checked));
  const s = document.createElement('span'); s.textContent = tr('交叉處畫跳線', 'Hops where wires cross');
  l.title = tr('兩條線交叉時，橫線畫一個小半圓跳過（畫面與匯出圖片都有）', 'Where two wires cross, the horizontal one jumps over with a small half circle (canvas and exported image)');
  l.append(i, s); row.append(l);
}
afDrawPost.push(function lineHopsStep(r) { drawLineHops(); return r; });
afRenderLayers[afRenderLayers.length] = function hopToggleLayer(next, ...a) { const r = next(...a); hopToggle(); return r; };
{ const insp = document.getElementById('inspector'); if (insp) new MutationObserver(hopToggle).observe(insp, { childList: true, subtree: true }); }
afValidatePost[afValidatePost.length] = function lineHopsSaveStep(__r, raw) { if (raw && raw.afLineHops === true && __r && !__r.schedule) __r.afLineHops = true; return __r; };
{ const css = document.createElement('style'); css.textContent = '#inspector .v2f-hop-row{display:flex!important;align-items:center;gap:6px;margin:8px 0 0!important;font-size:12px;color:#405366;cursor:pointer}#inspector .v2f-hop-row input{width:auto!important;margin:0!important}'; document.head.append(css); }
window.afLineHops = { set: setLineHops, on: () => !!model.afLineHops, crossings: () => [...hopCrossings(model.edges, (e) => routes.get(e.id)?.ps).values()].reduce((n, l) => n + l.length, 0) };
