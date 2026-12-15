/**
 * @patch AC1
 * @title 起始畫面顯示時，被蓋住的編輯器上方列、工具列與狀態列設為 inert：Tab 與螢幕閱讀器不再走進 25 個看不見的按鈕
 * @layer shell
 * @anchor start #af2-layer .af2-start
 * @anchor start #af2-appbar
 * @anchor start #af2-cmdbar
 */
/* AC1 (critique 2026-12-09, P1): the start screen (#af2-layer .af2-start, mounted only while it shows) covers the
 * editor, but the editor's app bar and command bar stayed in the tab order: after the six tool tiles Tab went through
 * 25 covered controls (project name, 設計, 搜尋, 新建, 開啟, 匯出, 儲存, the whole toolbar) before reaching the start
 * screen's own top bar, and a screen reader announced 儲存／匯出 on the start screen. While the start screen is mounted
 * the editor's chrome is inert. Only elements this patch made inert are released (89-toolbox.js does the same for its
 * own), so the two never undo each other. Setting inert is an attribute change, which the childList observer below
 * does not see: it does not trigger itself. */
const START_INERT_SEL = '#af2-appbar, #af2-cmdbar, #af2-status, body > .rf-ribbon, body > header, body > .layout, body > footer, body > .ro-bar';
const startInert = new Set();
function syncStartInert() {
  const on = !!document.querySelector('#af2-layer .af2-start');
  if (on) {
    for (const el of document.querySelectorAll(START_INERT_SEL)) if (!el.inert) { el.inert = true; startInert.add(el); }
  } else if (startInert.size) {
    for (const el of startInert) el.inert = false;
    startInert.clear();
  }
}
let startInertQueued = false;
onBodyChange(() => {
  if (startInert.size && !document.querySelector('#af2-layer .af2-start')) { syncStartInert(); return; }
  if (startInertQueued) return; startInertQueued = true;
  // the shell mounts the start screen in one render; one check per frame is enough (the editor redraws often)
  requestAnimationFrame(() => { startInertQueued = false; syncStartInert(); });
});
syncStartInert();
window.afStartInert = { sync: syncStartInert, inert: () => [...startInert].map(e => e.id || e.className || e.tagName) };
