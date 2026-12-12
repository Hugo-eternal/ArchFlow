/**
 * @patch AX5
 * @title 滑過線路或接腳、或選取線路時，強調整個網路（同一接腳或接點相連的線、分岔點與名稱），其他線淡化；只是顯示
 * @layer engine
 */
// AX5 (user 2026-12-12, docs/arch-design-directions.md): on a dense diagram following a wire to its other end was
// hard: hovering a wire only gave that wire a faint halo (.hit:hover) and selecting it marked that wire alone.
// Now the whole net (netMembers, patch AX1: wires that share a pin or a junction) is stressed while the mouse is
// on one of its wires, names or pins, and while one of its wires is selected: its wires get a soft glow and full
// opacity (also when the function / power view fades them), every other wire, name, split dot and multi-line
// mark is faded. It is done with one generated <style> keyed on data-edge-id, so the drawing itself, the undo
// history and the exported image (which copies #edges, not the page's styles) do not change.
let netHover = null;          // edge ids under the mouse, or null
function netIdsOf(edgeIds) {
  const want = new Set(edgeIds), out = new Set();
  for (const members of netMembers(model.edges, (e) => routes.get(e.id)?.ps || [{}, {}])) if (members.some((m) => want.has(m.e.id))) for (const m of members) out.add(m.e.id);
  for (const id of want) out.add(id);
  return [...out];
}
function tagWires() {
  const group = document.getElementById('edges'); if (!group || isSchedule()) return;
  for (const cls of ['wire', 'wire-hit']) {
    const els = group.querySelectorAll('path.' + cls);
    if (els.length !== model.edges.length) continue;            // one per wire, in model order (as view emphasis assumes)
    els.forEach((el, i) => { el.dataset.edgeId = model.edges[i].id; });
  }
}
function netHighlight() {
  let style = document.getElementById('v2fNetStyle');
  if (!style) { style = document.createElement('style'); style.id = 'v2fNetStyle'; document.head.append(style); }
  const sel = selection?.type === 'edge' && !isSchedule() ? [selection.id] : [];
  const seed = netHover && netHover.length ? netHover : sel;
  if (!seed.length || isSchedule() || model.edges.length < 2) { style.textContent = ''; document.body.classList.remove('v2f-net-on'); return; }
  const ids = netIdsOf(seed);
  if (ids.length === model.edges.length) { style.textContent = ''; document.body.classList.remove('v2f-net-on'); return; }   // the net is the whole drawing: nothing to fade
  const q = (id) => CSS.escape(id), not = ids.map((id) => `:not([data-edge-id="${q(id)}"])`).join(''), notDots = ids.map((id) => `:not([data-edges~="${q(id)}"])`).join('');
  const on = ids.map((id) => `body.v2f-net-on #edges path.wire[data-edge-id="${q(id)}"]`).join(',');
  style.textContent =
    `${on}{opacity:1!important;stroke-dasharray:none!important;filter:drop-shadow(0 0 2.5px rgba(37,99,235,.55))}` +
    `body.v2f-net-on #edges path.wire[data-edge-id]${not},body.v2f-net-on #edges text.netlabel[data-edge-id]${not},body.v2f-net-on #edges .v2f-multi[data-edge-id]${not}{opacity:.22!important}` +
    `body.v2f-net-on #edges circle.v2f-split${notDots}{opacity:.22!important}`;
  document.body.classList.add('v2f-net-on');
}
function netTarget(t) {
  if (!t || !t.closest) return null;
  const w = t.closest('#edges [data-edge-id]'); if (w) return [w.dataset.edgeId];
  const port = t.closest('.port[data-port]'), block = port?.closest('.block');
  if (port && block) { const ids = model.edges.filter((e) => [e.a, e.b].some((x) => x.node === block.id && x.port === port.dataset.port)).map((e) => e.id); return ids.length ? ids : null; }
  return null;
}
document.addEventListener('pointerover', (ev) => {
  if (isSchedule() || (typeof drag !== 'undefined' && drag)) return;
  const ids = netTarget(ev.target), key = ids ? ids.join(' ') : '';
  if (key === (netHover || []).join(' ')) return;
  netHover = ids; netHighlight();
}, true);
document.addEventListener('pointerout', (ev) => { if (!ev.relatedTarget && netHover) { netHover = null; netHighlight(); } });   // left the page
afDrawPost.push(function netHighlightStep(r) { tagWires(); netHighlight(); return r; });
window.afNetHighlight = { ids: () => [...document.querySelectorAll('#edges path.wire[data-edge-id]')].filter((p) => getComputedStyle(p).opacity === '1').map((p) => p.dataset.edgeId), active: () => document.body.classList.contains('v2f-net-on'), net: netIdsOf };
