/**
 * @patch PQ26
 * @title 上方列靠右的按鈕（說明與快速鍵等）提示改為靠右對齊，不再被視窗右緣切掉、不再讓 App 比視窗寬
 * @layer shell
 * @anchor editor .af2-appbar
 */
/* PQ26 (power-sequence audit 2026-12-14): the tooltip of 「說明與快速鍵（?）」 at the right end of the app bar started at the
 * button and ran past the window's right edge (cut off, over the editor's 適合寬度); its transparent ::before made the app
 * 33–43 px wider than the window, so scrolling something into view in the power-sequence editor (顯示 → 壓縮長間隔) moved
 * the whole app 33 px left. As AQ33 did for the save state, a tooltip of an app-bar control within 160 px of the right
 * edge is aligned to the control's right side (class v2f-tip-end, kept up to date on resize and when the bar changes). */
function appbarTipEdge() {
  for (const e of document.querySelectorAll('.af2-appbar [data-tip]')) {
    const end = e.getBoundingClientRect().right > innerWidth - 160;
    if (e.classList.contains('v2f-tip-end') !== end) e.classList.toggle('v2f-tip-end', end);
  }
}
{ const css = document.createElement('style'); css.textContent = '.af2-appbar .v2f-tip-end[data-tip]::before{left:auto;right:0;translate:0 -3px}.af2-appbar .v2f-tip-end[data-tip]:hover::before,.af2-appbar .v2f-tip-end[data-tip]:focus-visible::before{translate:0 0}'; document.head.append(css); }
new MutationObserver(() => requestAnimationFrame(appbarTipEdge)).observe(document.body, { childList: true, subtree: true });
addEventListener('resize', appbarTipEdge);
requestAnimationFrame(appbarTipEdge);
window.afAppbarTipEdge = appbarTipEdge;
