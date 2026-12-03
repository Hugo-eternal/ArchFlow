/**
 * @patch BD3
 * @title 方塊依內容重排接腳：接腳以固定間距置中排列，方塊高度＝文字所需與接腳列數的較大值（一個復原步驟）
 * @layer engine
 */
// User 2026-12-03 (block design review): a block's ports were spread evenly over its whole height (the LCD panel of the
// car template is 520 px for six pins) and its height had no rule. This lays the ports of each side out from the
// centre at a fixed pitch (20 px; two cells on a grid above 10, like connectors) and sets the height to
// max(what the text needs, (ports on the busiest side + 1) × pitch), on the grid. Ports keep their ids and sides, so
// wires stay on them; hand routes on the moved ports are routed again. Old drawings are not changed by themselves:
// 方塊 panel → 位置與尺寸 → 依內容重排接腳 (the selection), and 調到投影片可讀 (all blocks).
// Library parts (symbols, connectors, LCD modules, shapes) keep their own layout.
function pinsGrid() { return model.afGrid?.enabled ? Number(model.afGrid.size) || 10 : 10; }
function pinsPitch() { const g = pinsGrid(); return g > 10 ? 2 * g : 20; }
const pinsPlain = n => n && !n.afSym && !n.afShape && !n.afConn && !n.afLcd;
/** The height the block's text needs (as afCompact measures it: the block at max-content). */
function pinsTextHeight(n) { const el = document.getElementById(n.id); if (!el) return n.h; const keep = el.style.cssText;
  for (const [p, v] of [['height', 'auto'], ['min-height', '0']]) el.style.setProperty(p, v, 'important'); const h = el.offsetHeight; el.style.cssText = keep; return h; }
/** Lay one block out; returns true when something changed. keep: centre on the block's current size (second pass, after
 *  the engine has grown the block to fit its content). */
function pinsRepitch(n, keep) {
  if (!pinsPlain(n) || !n.ports?.length) return false;
  const g = pinsGrid(), P = pinsPitch(), up = v => Math.ceil(v / g) * g, bySide = { l: [], r: [], t: [], b: [] };
  for (const p of n.ports) (bySide[p.side] || (bySide[p.side] = [])).push(p);
  const rows = Math.max(bySide.l.length, bySide.r.length), cols = Math.max(bySide.t.length, bySide.b.length);
  const h = keep ? n.h : Math.max(60, up(pinsTextHeight(n)), up((rows + 1) * P)), w = keep ? n.w : Math.max(n.w, up((cols + 1) * P));
  const before = JSON.stringify([n.w, n.h, n.ports.map(p => [p.t, p.afGridOffset])]);
  n.h = h; n.w = w;
  for (const [side, list] of Object.entries(bySide)) {
    if (!list.length) continue; const len = side === 'l' || side === 'r' ? h : w, k = list.length;
    const start = Math.round((len - (k - 1) * P) / 2 / g) * g; // centred, on the grid
    list.sort((a, b) => (a.t ?? .5) - (b.t ?? .5)).forEach((p, i) => { const off = start + i * P; p.t = +(off / len).toFixed(4); if (model.afGrid?.enabled) p.afGridOffset = off; else delete p.afGridOffset; });
  }
  return before !== JSON.stringify([n.w, n.h, n.ports.map(p => [p.t, p.afGridOffset])]);
}
/** Several blocks, one undo step; quiet for 調到投影片可讀. Returns how many changed, or null when refused. */
function pinsRelayout(nodes, quiet) {
  if (!blockDesign()) return 0; const sig = n => JSON.stringify([n.w, n.h, n.ports.map(p => [p.t, p.afGridOffset])]), was = new Map(nodes.map(n => [n.id, sig(n)]));
  let changed = nodes.filter(n => pinsRepitch(n)); const keep = JSON.stringify(model);
  if (changed.length) { const planned = new Map(changed.map(n => [n.id, n.h])); render();
    // the engine grows a block to fit its content (title, values): centre the ports again on the size it got
    const grown = changed.filter(n => n.h !== planned.get(n.id)); if (grown.length) { grown.forEach(n => pinsRepitch(n, true)); render(); }
    changed = changed.filter(n => sig(n) !== was.get(n.id)); }
  if (!changed.length) { if (keep !== JSON.stringify(model)) render(); if (!quiet) notify(tr('接腳已經依內容排列。', 'The ports are already laid out by content.')); return 0; }
  const ids = new Set(changed.map(n => n.id)); for (const e of model.edges) if (ids.has(e.a?.node) || ids.has(e.b?.node)) { e.manual = null; delete e.afCleanRoute; }
  const top = past[past.length - 1]; if (typeof drawEdges === 'function') drawEdges(); commit(); if (past[past.length - 1] === top) return null;
  if (!quiet) notify(tr(`已依內容重排 ${changed.length} 個方塊的接腳（可復原）。`, `Ports of ${changed.length} block(s) laid out by content (undo available).`));
  return changed.length;
}
/* the block panel: 位置與尺寸 → 依內容重排接腳 */
function pinsButton() {
  const insp = document.getElementById('inspector'); if (!insp) return; const n = selection?.type === 'node' ? model.nodes.find(x => x.id === selection.id) : null;
  const box = insp.querySelector('details.fb-group[data-fb-group="geometry"] .fb-group-body') || insp.querySelector('details.fb-group[data-fb-group="geometry"]');
  const old = document.getElementById('v2fRepitch'); if (!pinsPlain(n) || !n.ports?.length || !box) { old?.remove(); return; } if (old && box.contains(old)) return; old?.remove();
  const b = document.createElement('button'); b.type = 'button'; b.id = 'v2fRepitch'; b.className = 'af24-flip'; b.textContent = tr('依內容重排接腳', 'Lay out ports by content');
  b.title = tr('接腳以固定間距置中排列，方塊高度依文字與接腳數決定；接線保留', 'Ports at a fixed pitch from the centre; the height follows the text and the number of ports; wires stay');
  b.addEventListener('click', () => { const ids = window.afMulti?.size?.() > 1 ? window.afMulti.ids() : [n.id]; pinsRelayout(ids.map(id => model.nodes.find(x => x.id === id)).filter(Boolean)); });
  box.append(b);
}
{ const insp = document.getElementById('inspector'); if (insp) new MutationObserver(() => pinsButton()).observe(insp, { childList: true, subtree: false }); }
window.afBlocks = { repitch: pinsRelayout, pitch: pinsPitch };
