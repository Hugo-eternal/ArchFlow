/**
 * @patch PQ1
 * @title 上電時序：在時序表欄位打字後直接按 Ctrl+S，存檔包含正在輸入的值，焦點留在原欄位
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ1 (power-sequence audit 2026-12-14): a value typed in the timing table and saved with Ctrl+S before Enter was not
 * in the file (TYPED-NAME was saved as 「VBAT（KL30）」, 77 as 1) although the notice said it was saved, and the focus
 * then fell to the app's <body>, where Delete and the arrows did nothing. The editor's save (vt) asked the host to save
 * while the cell still held the text; the host's 儲存 (L472) blurred the iframe, so the cell committed only after the
 * file was written. Now the editor commits the cell first (blur), waits one task so that React renders and its effect
 * passes the new document to the host (ha.change), then saves and puts the focus back in the cell; L472 no longer blurs an iframe (as the
 * autosave, IS2). */
frameSrcFix('af2-seq-frame', 'PQ1 commit the cell before saving',
  'vt=()=>{if(Ut){ha.save();return}',
  'vt=()=>{if(Ut){const af2A=document.activeElement,af2K=af2A&&af2A!==document.body&&af2A.matches?.("input,textarea,select");if(!af2K){ha.save();return}af2A.blur();setTimeout(()=>{ha.save();af2A.isConnected&&af2A.focus({preventScroll:!0})},0);return}');
