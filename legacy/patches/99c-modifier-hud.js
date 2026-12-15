/**
 * @patch OPT7
 * @title 底部動態組合鍵提示列（Contextual Modifier HUD）：游標懸停接腳、線路、方塊、文字或畫布時即時提示可用修飾鍵操作，消除隱藏操作門檻
 * @layer shell
 * @anchor editor .af2-status
 */
/* OPT7: Contextual Modifier HUD. Surfaces high-efficiency direct-manipulation gestures (Shift+drag pin along edge,
 * Alt+drag duplicate block, Shift+click multi-select, double-click segment/rename, drag empty space to pan) directly in the
 * bottom status bar based on what the pointer is hovering over — zero extra MutationObservers, auto-yields to active
 * status notices and hides on narrow screens (< 1120 px). */
let hudCtx = 'idle';

const HUD_HINTS = {
  port: () => tr('拖曳：拉出連線 ｜ Shift+拖曳：沿邊滑動 ｜ 雙擊：改名', 'Drag: wire | Shift+drag: slide pin | Double-click: rename'),
  wire: () => tr('拖曳線段：調整路徑 ｜ 雙擊：改名／加轉折 ｜ 右鍵：線路選單', 'Drag segment: reroute | Double-click: rename / dogleg | Right-click: wire menu'),
  block: () => tr('Shift+點選：多選 ｜ Alt+拖曳：複製 ｜ 雙擊：改名', 'Shift+click: multi-select | Alt+drag: duplicate | Double-click: rename'),
  text: () => tr('雙擊：編輯文字 ｜ Alt+拖曳：複製 ｜ Del：刪除', 'Double-click: edit text | Alt+drag: duplicate | Del: delete'),
  // the canvas pans on a plain drag of empty space; Space is not needed (the first text said "Space+drag", 2026-12-15)
  canvas: () => tr('拖曳空白處：平移 ｜ Shift+拖曳：框選 ｜ 滾輪：縮放', 'Drag empty space: pan | Shift+drag: marquee | Wheel: zoom'),
  idle: () => ''
};

function classifyHudTarget(el) {
  if (!el || !el.closest?.('#view') || !blockDesign() || !(typeof projectMeta !== 'undefined' && projectMeta.started)) return 'idle';
  if (el.closest?.('[data-port],.port')) return 'port';
  if (el.closest?.('#edges [data-edge-id],path.wire,.wire-hit,.segment,.rc48-seg-handle,.rc48-corner-handle,.netlabel')) return 'wire';
  if (el.closest?.('.free-text')) return 'text';
  if (el.closest?.('#blocks .block')) return 'block';
  if (el.id === 'view' || el.id === 'world' || el.id === 'edges' || el.id === 'blocks' || el.id === 'wires') return 'canvas';
  return 'idle';
}

function syncModHud() {
  const bar = document.querySelector('.af2-status');
  if (!bar) return;
  let el = bar.querySelector(':scope > .v2f-mod-hud');
  if (!el) {
    el = document.createElement('span');
    el.className = 'v2f-mod-hud';
    el.setAttribute('aria-live', 'off');
    const notice = bar.querySelector('.af2-status-notice');
    if (notice) notice.after(el);
    else {
      const sp = bar.querySelector('.af2-spacer');
      if (sp) sp.before(el); else bar.append(el);
    }
  }
  const noticeBusy = !!(bar.querySelector('.af2-status-notice')?.textContent?.trim());
  const text = (!noticeBusy && blockDesign()) ? (HUD_HINTS[hudCtx]?.() || '') : '';
  if (el.textContent !== text) el.textContent = text;
  el.hidden = !text;
}

let hudNoticeTimer = 0;
function setHudContext(next) {
  hudCtx = next;
  syncModHud();
}

document.addEventListener('pointerover', ev => setHudContext(classifyHudTarget(ev.target)), true);
document.addEventListener('pointerout', ev => { if (!ev.relatedTarget) setHudContext('idle'); });
const scheduleHudSync = () => {
  clearTimeout(hudNoticeTimer);
  hudNoticeTimer = setTimeout(syncModHud, 560);
};
window.addEventListener('pointerdown', scheduleHudSync, true);
window.addEventListener('keydown', scheduleHudSync, true);
onBodyFrame(syncModHud);

{
  const css = document.createElement('style');
  css.id = 'v2f-mod-hud-css';
  css.textContent =
    '.v2f-mod-hud{color:var(--af-muted);font-size:12px;padding:2px 8px;border-radius:4px;background:var(--af2-hover);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto;pointer-events:none}' +
    '.v2f-mod-hud[hidden]{display:none!important}' +
    '@media (max-width:1120px){.v2f-mod-hud{display:none!important}}';
  document.head.append(css);
}

window.afModHud = {
  context: () => hudCtx,
  text: () => document.querySelector('.af2-status > .v2f-mod-hud')?.textContent || '',
  setContext: ctx => setHudContext(HUD_HINTS[ctx] ? ctx : 'idle'),
  sync: syncModHud
};
