/**
 * @patch FB5o
 * @title 接腳排序：屬性面板拖曳接腳列，或 Alt＋↑↓ 移動選取的接腳（同一邊內換位置；鎖定的接腳不動；一次復原）
 * @layer engine
 */
// The only ways to reorder pins were dragging them one by one on the block or "arrange by connections". Now a pin
// trades places with its neighbours on the same side: the pins keep the slots the side already had (t and, with the
// grid on, afGridOffset), only who sits in which slot changes. Wires on the moved pins drop their manual path and are
// routed again. The panel rows are sorted by side and position (portTable), so the row order is the pin order.
const PIN_SIDE = { l: ['左邊', 'left side'], r: ['右邊', 'right side'], t: ['上邊', 'top side'], b: ['下邊', 'bottom side'] };
function pinSideOrder(n, side) { return n.ports.filter(p => p.side === side).sort((a, b) => (a.t ?? 0) - (b.t ?? 0)); }
/** Move pin pid of block nodeId to place index (0-based) among the pins of its side. True when the diagram changed. */
function movePinTo(nodeId, pid, index) {
  const n = model.nodes.find(x => x.id === nodeId), p = n?.ports.find(x => x.id === pid); if (!p) return false;
  const row = pinSideOrder(n, p.side), from = row.indexOf(p); index = Math.max(0, Math.min(row.length - 1, index));
  if (from === index) return false;
  if (n.afLocked) { notify(tr('這個方塊已鎖定，接腳順序不能改。', 'This block is locked, so its pin order cannot change.')); return false; }
  const next = [...row]; next.splice(from, 1); next.splice(index, 0, p);
  if (next.some((q, i) => q.afLocked && row[i] !== q)) { notify(tr('中間有已鎖定的接腳，順序不能改。', 'A locked pin is in the way, so the order cannot change.')); return false; }
  const slots = row.map(q => ({ t: q.t, off: q.afGridOffset })), moved = new Set();
  next.forEach((q, i) => { if (row[i] === q) return; moved.add(q.id); q.t = slots[i].t; if (slots[i].off == null) delete q.afGridOffset; else q.afGridOffset = slots[i].off; });
  for (const e of model.edges) if ([e.a, e.b].some(r => r.node === n.id && moved.has(r.port))) { e.manual = null; delete e.afRouteOnly; delete e.afLabelMark; }
  if (selection?.type === 'node' && selection.id === n.id) selection.port = p.id;
  render(); commit(); inspector();
  const side = PIN_SIDE[p.side] || ['', ''];
  notify(tr(`${p.name || '接腳'} 移到${side[0]}第 ${index + 1} 個；可按 Ctrl＋Z 復原。`, `${p.name || 'Pin'} is now number ${index + 1} on the ${side[1]}; Ctrl+Z undoes it.`));
  return true;
}
function movePinBy(nodeId, pid, step) {
  const n = model.nodes.find(x => x.id === nodeId), p = n?.ports.find(x => x.id === pid); if (!p) return false;
  return movePinTo(nodeId, pid, pinSideOrder(n, p.side).indexOf(p) + step);
}
function refocusPinRow(pid) { // the panel is rebuilt after the change (now and once more by the observers): focus the new row
  const go = () => { const input = document.querySelector(`#inspector .af15-port[data-port="${CSS.escape(pid)}"] .af15-port-name`); if (input && document.activeElement !== input) input.focus(); };
  go(); requestAnimationFrame(go); setTimeout(go, 60);
}
// Alt + ↑ / ↓: the pin whose panel row has the focus, or the pin selected on the canvas (↑ = towards the top or left end)
window.addEventListener('keydown', function pinOrderKeys(ev) {
  if (!ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey || (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') || !blockDesign() || document.querySelector('dialog[open]')) return;
  const row = ev.target.closest?.('#inspector .af15-port[data-port]'), node = selection?.type === 'node' ? selection.id : null;
  const pid = row ? row.dataset.port : selection?.port; if (!node || !pid) return;
  if (!row && editingText(ev)) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  if (movePinBy(node, pid, ev.key === 'ArrowUp' ? -1 : 1) && row) refocusPinRow(pid);
}, true);
// drag a row of the pin list (anywhere but the name, side and delete controls; the IN/OUT tag still toggles on a click)
let pinDrag = null;
function pinRowsOfSide(nodeId, row) {
  const n = model.nodes.find(x => x.id === nodeId), side = n?.ports.find(p => p.id === row.dataset.port)?.side;
  return [...row.parentElement.querySelectorAll('.af15-port[data-port]')].filter(r => n.ports.find(p => p.id === r.dataset.port)?.side === side);
}
function pinDropIndex(d, y) { return d.rows.filter(r => r !== d.row).filter(r => { const b = r.getBoundingClientRect(); return b.top + b.height / 2 < y; }).length; }
function pinDropMark(d, index) {
  const others = d.rows.filter(r => r !== d.row);
  others.forEach((r, i) => { r.classList.toggle('v2f-pin-drop-before', i === index); r.classList.toggle('v2f-pin-drop-after', index === others.length && i === others.length - 1); });
}
function pinDragEnd(ev, cancel) {
  const d = pinDrag; pinDrag = null; if (!d) return;
  for (const r of d.rows) r.classList.remove('v2f-pin-drop-before', 'v2f-pin-drop-after');
  d.row.classList.remove('v2f-pin-dragging'); d.row.style.transform = '';
  if (!d.active || cancel) return;
  const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); }; // the click that ends a drag must not toggle the IN/OUT tag
  window.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', eat, true), 60);
  movePinTo(d.node, d.row.dataset.port, pinDropIndex(d, ev.clientY));
}
document.addEventListener('pointerdown', ev => {
  if (ev.button !== 0 || selection?.type !== 'node') return;
  const row = ev.target.closest?.('#inspector .af15-port[data-port]');
  if (!row || ev.target.closest('input,select,textarea,.af-port-pos,button:not(.af15-tag)')) return;
  pinDrag = { node: selection.id, row, y: ev.clientY, active: false }; pinDrag.rows = pinRowsOfSide(selection.id, row);
}, true);
window.addEventListener('pointermove', ev => {
  const d = pinDrag; if (!d) return;
  if (!d.active) { if (Math.abs(ev.clientY - d.y) < 5 || d.rows.length < 2) return; d.active = true; d.row.classList.add('v2f-pin-dragging'); }
  ev.preventDefault(); d.row.style.transform = `translateY(${ev.clientY - d.y}px)`; pinDropMark(d, pinDropIndex(d, ev.clientY));
}, true);
window.addEventListener('pointerup', ev => pinDragEnd(ev, false), true);
window.addEventListener('pointercancel', ev => pinDragEnd(ev, true), true);
{ const css = document.createElement('style'); css.textContent =
  '#inspector .af15-port[data-port]{cursor:grab}#inspector .af15-port[data-port] :is(input,select){cursor:auto}#inspector .af15-port[data-port] button{cursor:pointer}' +
  '#inspector .af15-port.v2f-pin-dragging{position:relative;z-index:2;cursor:grabbing;box-shadow:0 4px 12px rgba(16,32,48,.18);opacity:.95}' +
  '#inspector .af15-port.v2f-pin-drop-before{box-shadow:inset 0 3px #2B5C8A}#inspector .af15-port.v2f-pin-drop-after{box-shadow:inset 0 -3px #2B5C8A}';
  document.head.append(css); }
window.afPinOrder = { move: movePinTo, by: movePinBy, order: (nodeId, side) => { const n = model.nodes.find(x => x.id === nodeId); return n ? pinSideOrder(n, side).map(p => p.id) : []; } };
