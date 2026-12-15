/**
 * @patch SQ21
 * @title 時程鍵盤：時間軸每個任務、每條連線只留一個 Tab 停點；Tab 進畫布時不再捲動畫布容器（改用平移讓焦點可見）
 * @layer engine
 */
/* SQ21 (schedule audit 2026-12-13):
   - the timeline had two Tab stops per task (the dot on the axis and the card, same name and action) and two per link
     (the line and its 「+N 天」 label): 46 stops on the template before the zoom bar. The dot and the label are taken
     out of the Tab order (they still work with the mouse); the card and the line stay.
   - tabbing to a card the browser scrolled #view itself (overflow hidden; scrollLeft up to 1378), which the camera
     does not know about: the zoom bar went off screen and 適合畫面 did not undo it. #view is kept unscrolled and the
     camera pans just enough to show the focused item. */
afRenderLayers[afRenderLayers.length] = function scheduleTabOrderLayer(next, ...a) {
  const r = next(...a);
  if (typeof isSchedule === 'function' && isSchedule()) for (const e of document.querySelectorAll('#view circle.draggable-axis-point, #view g.graph-time-label')) e.setAttribute('tabindex', '-1');
  return r;
};
{
  const view = document.getElementById('view');
  if (view) {
    view.addEventListener('scroll', () => { if (view.scrollLeft || view.scrollTop) { view.scrollLeft = 0; view.scrollTop = 0; } });
    view.addEventListener('focusin', e => {
      if (e.target.closest('.v2f-gantt, .v2f-events') || typeof camera !== 'object') return;
      requestAnimationFrame(() => {
        if (view.scrollLeft || view.scrollTop) { view.scrollLeft = 0; view.scrollTop = 0; }
        const v = view.getBoundingClientRect(), r = e.target.getBoundingClientRect(), m = 24;
        if (!r.width && !r.height) return;
        let dx = 0, dy = 0;
        if (r.left < v.left + m) dx = v.left + m - r.left; else if (r.right > v.right - m) dx = Math.max(v.right - m - r.right, v.left + m - r.left);
        if (r.top < v.top + m) dy = v.top + m - r.top; else if (r.bottom > v.bottom - m) dy = Math.max(v.bottom - m - r.bottom, v.top + m - r.top);
        if (dx || dy) { camera.x += dx; camera.y += dy; applyCamera(); }
      });
    });
  }
}
/* SQ21: a dialog gives the focus back to the button that opened it, but the category and project dialogs (59k, 59n)
   redraw the panel or overview that holds that button when something is changed, so the focus fell to the page on
   closing. The opener is remembered by what identifies it (id, data-*, aria-label) and the button now in its place gets
   the focus. */
let dlgOpener = null;
function dlgKey(el) {
  if (!el || el === document.body) return null;
  if (el.id) return '#' + CSS.escape(el.id);
  const data = [...el.attributes].filter(a => a.name.startsWith('data-') && !a.name.startsWith('data-tip')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
  if (data) return el.tagName.toLowerCase() + data;
  const label = el.getAttribute('aria-label');
  return label ? `${el.tagName.toLowerCase()}[aria-label="${CSS.escape(label)}"]` : null;
}
let dlgLastAct = null;   // the button last pressed (a press or Enter / Space); the opener when the dialog takes the focus
const dlgAct = e => { const b = e.target.closest?.('button,[role=button],a[href]'); if (b && !b.closest('dialog')) dlgLastAct = { el: b, key: dlgKey(b), at: performance.now() }; };
// window, capture: before the handlers that open a dialog on click (59k, 59n listen on the document)
window.addEventListener('pointerdown', dlgAct, true);
window.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') dlgAct(e); }, true);
document.addEventListener('focusin', e => {
  const d = e.target.closest?.('dialog[open]');
  if (!d || dlgOpener?.dialog === d) return;
  const r = e.relatedTarget && !e.relatedTarget.closest?.('dialog') ? { el: e.relatedTarget, key: dlgKey(e.relatedTarget) } : dlgLastAct && performance.now() - dlgLastAct.at < 1500 ? dlgLastAct : null;
  if (r) dlgOpener = { dialog: d, el: r.el, key: r.key };
}, true);
document.addEventListener('close', e => {
  const o = dlgOpener;
  if (!o || o.dialog !== e.target) return;
  dlgOpener = null;
  // the panel may be redrawn again in the next frames: try for a few frames while the focus is on the page
  let tries = 4;
  const put = () => {
    // Recovering or replacing a project leaves the start screen for the editor: returning focus by aria-label
    // fallback would match the editor's .af2-project-name input and hijack focus away from the canvas.
    if ((o.dialog.id === 'v2fRecover' || o.dialog.id === 'v2fProjectChoice') && document.getElementById('startScreen')?.hidden) return;
    const a = document.activeElement;
    if (a && a !== document.body && !a.closest('dialog:not([open])')) return;   // still in the closed dialog: not given back
    const el = o.el.isConnected ? o.el : o.key ? document.querySelector(o.key) : null;
    el?.focus({ preventScroll: true });
    if (--tries > 0) requestAnimationFrame(put);
  };
  requestAnimationFrame(put);
}, true);
