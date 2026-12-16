/**
 * @patch AR1
 * @title 選取線路後，兩端的改接把手看得到、按得到：拖端點到另一個接腳或分支點，改接這條線的這一端（原本被接腳蓋住，拖曳反而新增一條線）
 * @layer engine
 */
// AR1 (architecture re-audit 2026-12-16): drawEdges draws a square handle on both ends of the selected wire (`.endpoint`,
// start(ev,{type:'reconnect'}), and finish() already moves that end, refusing a route through blocks), but the handles
// sit in the #edges SVG under #blocks: the pin (`.port`, z-index 12) or the branch point's hit circle got the press and
// started a new wire from it, and the handle was never seen either (opacity 0 until hover, which never reached it).
// The press is now taken in the capture phase, before the pin or branch point, when it lands on an end handle of the
// selected wire (its 10 px square, at least 16 screen px when zoomed out); the handles of the selected wire are drawn.
// Locked wires and wires of a locked block keep their ends; Alt / Shift / Ctrl presses keep their own gestures.
{ const css = document.createElement('style'); css.textContent = '#edges .endpoint{opacity:1}'; document.head.append(css); }
function wireEndAt(ev) {
  if (ev.button !== 0 || ev.altKey || ev.shiftKey || ev.ctrlKey || ev.metaKey || !blockDesign() || selection?.type !== 'edge') return null;
  if (!ev.target?.closest?.('#view') || ev.target.closest('input,textarea,select,button')) return null;
  const e = model.edges.find(x => x.id === selection.id); if (!e || e.afGridLocked || e.afLocked || e.locked) return null;   // locked as roLocked (L1550)
  const p = point(ev), r = Math.max(5, 8 / (camera.z || 1));
  for (const end of ['a', 'b']) {
    const ref = e[end];
    if (ref.node && model.nodes.find(n => n.id === ref.node)?.afLocked) continue;
    const a = anchor(ref); if (Math.abs(p.x - a.x) <= r && Math.abs(p.y - a.y) <= r) return { e, end };
  }
  return null;
}
window.addEventListener('pointerdown', ev => {
  const hit = wireEndAt(ev); if (!hit) return;
  ev.stopImmediatePropagation();
  start(ev, { type: 'reconnect', e: hit.e, end: hit.end });
}, true);
window.afWireReconnect = { at: wireEndAt };
