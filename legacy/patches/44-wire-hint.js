/**
 * @patch UX4
 * @title 架構圖怎麼連線一看就懂：滑過或選取方塊時接點加上外圈；有兩個以上方塊但還沒有線路時，畫布上方提示「從接點拖曳到另一個接點」（可關閉，連出第一條線後不再出現）；接點提示文字寫明連線方式
 * @layer engine
 */
/* UX4 (critique 2026-12-08 A1): on a blank design the only way to draw a wire is to drag from a 7 px pin dot. The dots
 * did not change on hover, the pin tooltip said 「Alt + 拖曳移動」 (moving, not connecting) and nothing on the screen
 * mentioned connecting, so people added blocks and stopped there.
 * Now: the pins of the block under the mouse or selected get a ring (hover / selection only, the drawing at rest and its
 * exports do not change), the tooltip reads 「拖曳到另一個接點即可連線；Alt + 拖曳移動」 (engine L1299), and while an
 * architecture design has two or more blocks and no wire yet a hint sits at the top of the canvas (the first-run tips card and the zoom control are at the bottom). It closes with
 * ✕, and for good once any design gets its first wire (remembered in this browser). */
const WIRE_HINT_KEY = 'archflow-wire-hint-done';
const wireHintDone = () => { try { return localStorage.getItem(WIRE_HINT_KEY) === '1'; } catch { return false; } };
const wireHintSetDone = () => { try { localStorage.setItem(WIRE_HINT_KEY, '1'); } catch { /* storage off */ } };
let wireHintClosed = false, wireHintLast = { id: null, wires: -1 };
function wireHint() {
  const view = document.getElementById('view');
  let h = document.getElementById('v2fWireHint');
  const m = typeof model === 'object' ? model : null;
  const blocks = m ? m.nodes.filter(n => !n.afText && n.type !== 'text').length : 0, wires = m ? (m.edges || []).length : 0;
  // done for good once the user draws a wire: this design had none and now has one (opening a template does not count)
  const did = typeof activeDesignId === 'undefined' ? null : activeDesignId, started = !!projectMeta?.started;
  if (started && did && wireHintLast.id === did && wireHintLast.wires === 0 && wires > 0 && !wireHintDone()) wireHintSetDone();
  wireHintLast = { id: did, wires: started ? wires : -1 };
  const show = started && !!view && !!m && blockDesign() && blocks >= 2 && wires === 0 && !wireHintDone() && !wireHintClosed && document.getElementById('startScreen')?.hidden !== false;
  if (!show) { if (h) h.hidden = true; return; }
  if (!h) {
    h = document.createElement('div'); h.id = 'v2fWireHint'; h.setAttribute('role', 'note');
    h.innerHTML = '<span class="v2f-wh-dot" aria-hidden="true"></span><span class="v2f-wh-text"></span><button type="button" class="v2f-wh-close">✕</button>';
    h.querySelector('.v2f-wh-close').addEventListener('click', () => { wireHintClosed = true; h.hidden = true; });
    view.append(h);
  }
  h.querySelector('.v2f-wh-text').textContent = tr('連線：把滑鼠移到方塊邊上的接點（○），按住拖曳到另一個方塊的接點後放開。', 'To connect: point at a pin (○) on a block edge, drag it onto a pin of another block and release.');
  h.querySelector('.v2f-wh-close').setAttribute('aria-label', tr('關閉提示', 'Close the hint'));
  h.hidden = false;
}
{
  const css = document.createElement('style');
  css.textContent =
    // pins grow on the block under the pointer or the selected one; at rest (and in exports) they keep their size
    // (a ring around the dot, not a scale: the pin name is a child of the dot and must keep its size)
    '#world .block:hover .port,#world .block.selected .port{box-shadow:0 0 0 4px rgba(43,92,138,.22);transition:box-shadow .12s ease-out}' +
    '#world .block .port:hover{box-shadow:0 0 0 6px rgba(43,92,138,.32)}' +
    '@media (prefers-reduced-motion:reduce){#world .block .port{transition:none!important}}' +
    '#v2fWireHint{position:absolute;left:50%;top:14px;translate:-50% 0;z-index:40;display:flex;align-items:center;gap:10px;max-width:min(560px,calc(100% - 32px));padding:8px 8px 8px 14px;border:1px solid #D5DEE7;border-radius:10px;background:#fff;box-shadow:0 4px 14px rgba(20,32,44,.10);font-size:13px;line-height:1.45;color:#14202C}' +
    '#v2fWireHint[hidden]{display:none}#v2fWireHint .v2f-wh-dot{flex:0 0 auto;width:9px;height:9px;border-radius:50%;border:2px solid #2B5C8A;background:#fff}' +
    '#v2fWireHint .v2f-wh-close{flex:0 0 auto;width:28px;height:28px;border:0;border-radius:6px;background:none;color:#5B6B7C;cursor:pointer;font-size:13px}#v2fWireHint .v2f-wh-close:hover{background:#EEF2F6;color:#14202C}';
  document.head.append(css);
}
{
  let q = 0; const queue = () => { if (!q) q = requestAnimationFrame(() => { q = 0; wireHint(); }); };
  const world = document.getElementById('world');
  if (world) new MutationObserver(queue).observe(world, { childList: true, subtree: true });
  const wires = document.getElementById('wires');
  if (wires) new MutationObserver(queue).observe(wires, { childList: true });
  new MutationObserver(queue).observe(document.getElementById('startScreen') || document.body, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('pointerup', queue, true); window.addEventListener('keyup', queue, true);
  queue();
}
window.afWireHint = { shown: () => !!document.getElementById('v2fWireHint') && !document.getElementById('v2fWireHint').hidden, reset: () => { wireHintClosed = false; try { localStorage.removeItem(WIRE_HINT_KEY); } catch { /* */ } wireHint(); } };
