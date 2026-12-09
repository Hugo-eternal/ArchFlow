/**
 * @patch UX8
 * @title 架構圖匯出對話框：「預覽輸出」與匯出結果移到底部按鈕列，不必捲動就看得到；匯出後顯示「已匯出…」
 * @layer engine
 */
/* UX8 (critique 2026-12-08 E3): in the architecture export dialog 「預覽輸出」 sat below the options (under the fold at
 * 900 px, the fit buttons cut off at 1366 × 768), and the result 「已匯出 2560 × 1440 px。」 was written at the very end
 * of the scrolling body in 11 px, so after 匯出檔案 nothing visible happened (the message also went to the dimmed
 * status bar). Now the footer holds the result on the left and 預覽輸出 / 匯出檔案 on the right; the result is 13 px
 * and green when the export worked. */
function exportFoot() {
  const foot = document.querySelector('#exportDialog .export-foot'), pv = document.getElementById('previewExport'), st = document.getElementById('exportStatus'), go = document.getElementById('doExport');
  if (!foot || !pv || !st || !go || foot.contains(pv)) return;
  foot.classList.add('v2f-export-foot'); foot.prepend(st); foot.insertBefore(pv, document.getElementById('cancelExport') || go);   // AC3: 放大預覽 · 取消 · 下載
}
{
  const css = document.createElement('style');
  css.textContent = '#exportDialog .v2f-export-foot{display:flex;align-items:center;gap:10px}' +
    '#exportDialog .v2f-export-foot #exportStatus{flex:1;min-width:0;font-size:13px!important;line-height:1.4;color:#33414F}' +
    '#exportDialog .v2f-export-foot #exportStatus:not(:empty){font-weight:600}#exportDialog .v2f-export-foot #exportStatus.is-ok{color:#1D6B43}' +
    '#exportDialog .v2f-export-foot #previewExport,#exportDialog .v2f-export-foot #cancelExport{width:auto!important;flex:0 0 auto;font-size:13px!important;padding:0 14px!important;height:40px;margin:0}' +
    '#exportDialog .v2f-export-foot #doExport{width:auto!important;flex:0 0 auto;min-width:140px;margin:0!important;height:40px;padding:0 18px}';
  document.head.append(css);
}
// green when the status says the export worked (the engine writes 已匯出… / Exported…)
new MutationObserver(() => { const st = document.getElementById('exportStatus'); if (st) st.classList.toggle('is-ok', /^(已匯出|Exported)/.test(st.textContent.trim())); })
  .observe(document.getElementById('exportStatus') || document.body, { childList: true, characterData: true, subtree: true });
exportFoot();
window.afExportFoot = { placed: () => !!document.querySelector('#exportDialog .export-foot #previewExport') };
