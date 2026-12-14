/**
 * @patch PQ3
 * @title 上電時序：匯入的列先經與開檔相同的清理；編輯器若仍發生錯誤，自動以最後的內容重新載入，不再整頁空白
 * @layer shell
 * @anchor editor .layout
 */
/* PQ3 (power-sequence audit 2026-12-14): 匯入 a JSON whose row had no on／off object blanked the whole editor (React:
 * "Cannot read properties of undefined (reading 'hold')"); Ctrl+Z, a new sequence design and switching designs did not
 * bring it back, only reloading the page did. The editor's import (wa) used the file's rows as they were; the host
 * cleans every document it receives (jf: the same cleaning as opening a project), but the editor kept the raw rows.
 * Now the import passes the rows through the host's cleaning first (window.afSeqDiagram, which is jf), and the notice
 * counts the rows that were kept. Should a render still fail, the editor root is created with onUncaughtError: the
 * editor tells the user and reloads itself from the host's document (the last good change); a second failure within
 * 10 s does not reload again (no loop) and leaves the notice. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ3 clean imported rows',
    'Vt(Z=>{Ut||(Z.name=O.name||c(',
    'Ut&&window.parent.afSeqDiagram&&(O={...O,rails:window.parent.afSeqDiagram({sequence:{rails:O.rails}}).sequence.rails});Vt(Z=>{Ut||(Z.name=O.name||c(');
  frameSrcFix('af2-seq-frame', 'PQ3 reload after a render error',
    '(0,ag.createRoot)(document.getElementById("root"))',
    U('(0,ag.createRoot)(document.getElementById("root"),{onUncaughtError:af2E=>{console.warn("[seq editor]",af2E);const af2H=Ut?window.parent:null,af2N=Date.now(),af2R=af2H&&!(af2N-(af2H.afSeqCrashAt||0)<1e4);af2H&&(af2H.afSeqCrashAt=af2N);ha?.toast({text:af2R?c("時序編輯器發生錯誤，已用最後一次的內容重新載入。","The sequence editor hit an error and was reloaded with the last change."):c("時序編輯器發生錯誤，請重新整理頁面；資料沒有遺失。","The sequence editor hit an error. Reload the page; no data was lost.")});af2R&&location.reload()}})'));
}
