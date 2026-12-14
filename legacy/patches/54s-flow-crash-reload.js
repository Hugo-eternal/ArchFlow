/**
 * @patch FQ19
 * @title 流程圖：編輯器繪圖出錯時不再永久空白——提示並用最後一次的內容重新載入（10 秒內第二次就只提示，不重複重載）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ19 (flowchart audit 2026-12-14, as PQ3): a render error in the flowchart editor (React has no error boundary there)
 * left #root empty for good: undo, switching designs and a new flowchart design all stayed blank, with no word; the
 * project kept the last good change. No document found in the audit causes one (40 random files), so this is a guard:
 * the editor's root is created with onUncaughtError, as 49k does for the power sequence: it tells the user and reloads
 * the frame, which reads the host's document (the last good change); a second failure within 10 s only tells the user
 * to reload the page. */
frameSrcFix('af2-flow-frame', 'FQ19 a render error reloads the editor',
  '(0,Xg.createRoot)(document.getElementById("root"))',
  U('(0,Xg.createRoot)(document.getElementById("root"),{onUncaughtError:af2E=>{console.warn("[flow editor]",af2E);const af2H=Bt?window.parent:null,af2N=Date.now(),af2R=af2H&&!(af2N-(af2H.afFlowCrashAt||0)<1e4),af2En=document.documentElement.lang==="en";af2H&&(af2H.afFlowCrashAt=af2N);try{Bt?.toast({text:af2R?(af2En?"The flowchart editor hit an error and was reloaded with the last change.":"流程圖編輯器發生錯誤，已用最後一次的內容重新載入。"):(af2En?"The flowchart editor hit an error. Reload the page; no data was lost.":"流程圖編輯器發生錯誤，請重新整理頁面；資料沒有遺失。")})}catch{}af2R&&location.reload()}})'));
