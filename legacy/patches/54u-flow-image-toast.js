/**
 * @patch FQ22
 * @title 流程圖：插入圖片後存檔，不再跳出錯誤的提醒「流程圖裡的圖片只在本次開啟期間保留，沒有存進專案檔」（UX6 起圖片已存進專案檔）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ22 (flowchart audit 2026-12-14; user: A): since UX6 (patch 45) the pictures of a flowchart are saved with the project
 * (diagram.afFlowImages), but the shell still answers a click on 儲存 (or Ctrl+S) in a project whose flowchart holds
 * pictures with the toast 「提醒：流程圖裡的圖片只在本次開啟期間保留，沒有存進專案檔。」 (id flow-img, L5734), which says
 * the opposite of what happened. The shell has no source, so this layer closes that toast through its own 關閉 button as
 * soon as it appears (hidden until then, so it does not flash). */
const FLOW_IMG_TOAST = /^(提醒：流程圖裡的圖片只在本次開啟期間保留|Note: pictures in flowcharts last only for this session)/;
function dropFlowImageToast() {
  for (const t of document.querySelectorAll('.af2-toasts .af2-toast')) {
    if (t.dataset.v2fDropped || !FLOW_IMG_TOAST.test(t.querySelector('span')?.textContent || '')) continue;
    t.dataset.v2fDropped = '1'; t.style.visibility = 'hidden';
    t.querySelector('.af2-toast-close')?.click();
  }
}
new MutationObserver(dropFlowImageToast).observe(document.body, { childList: true, subtree: true });
window.afFlowImageToast = { drop: dropFlowImageToast };
