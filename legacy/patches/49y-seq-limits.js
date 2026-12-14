/**
 * @patch PQ2
 * @title 上電時序：編輯器套用與存檔相同的上限（名稱 100、標籤 40、備註 500 字，電壓 ±10000，時間 0–10⁷ ms，最多 200 列），超過時調整並說明；滿 200 列時新增與複製標示停用；匯入回報略過與修正的列（49k）
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ2 (power-sequence audit 2026-12-14; user 2026-12-14: A, keep 200 rows): the editor and the saved file were not the
 * same document. The shell cleans the sequence only when it stores it in the model (jf: 200 rows, ids, name 100, label
 * 40, voltage ±1e4, times 0–1e7, note 500) and the editor never knew: importing 6 rows said 「已匯入 6 列」 and saved 3;
 * 250 saved 200; a value past a limit stayed on screen and was cut in the file; and **adding a row to 200 dropped the
 * last of the existing rows from the file**. Now:
 * - every change of the editor's document (Vt) applies the limits itself: texts are cut (never in the middle of an
 *   emoji), numbers clamped, and a notice says which limits apply; a change that would take the rows past 200 is not
 *   made and the notice says so (add, add signal, duplicate and import alike);
 * - the text cells (te), the chart's rename field and the step label field have maxLength;
 * - with 200 rows the add and duplicate buttons are marked aria-disabled with a title saying why (pressing one gives
 *   the notice);
 * - 匯入 cleans the rows with the engine's afSeqClean (49k): a bad or duplicate id gets a new id instead of the row being
 *   dropped, and the notice says how many rows were skipped (past 200) and how many values were repaired.
 * With the editor's document within the limits, the host's change() (jf) no longer cuts anything silently. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ2 every change keeps the limits',
    'let Z=m2(O);return w(Z),',
    U('let Z=m2(O);if(w(Z),Ut&&Z.rails.length>200&&Z.rails.length>O.rails.length)return queueMicrotask(()=>ha.toast({text:c("最多 200 列：請先刪除不需要的列再新增。","200 rows at most: delete rows you do not need before adding more.")})),O;return(af2L=>{let af2X=!1;const af2S=(o,k,n)=>{typeof o[k]=="string"&&o[k].length>n&&(o[k]=o[k].slice(0,n).replace(/[\\ud800-\\udbff]$/,""),af2X=!0)},af2M=(o,k,lo,hi)=>{const v=o[k];typeof v=="number"&&(v<lo||v>hi)&&(o[k]=Math.max(lo,Math.min(hi,v)),af2X=!0)};af2S(af2L,"name",100);for(const r of af2L.rails){af2S(r,"name",100),af2S(r,"note",500),af2M(r,"v",-1e4,1e4);for(const q of[r.on,r.off,r.on?.fall])q&&(af2S(q,"label",40),af2M(q,"delay",0,1e7),af2M(q,"ramp",0,1e7))}af2X&&Ut&&queueMicrotask(()=>ha.toast({text:c("超過上限的值已調整：名稱最多 100 字、標籤 40 字、備註 500 字，電壓 ±10000 V，時間 0–10000000 ms。","Values past the limits were adjusted: names up to 100 characters, labels 40, notes 500; voltage ±10000 V; times 0–10000000 ms.")}))})(Z),'));
  frameSrcFix('af2-seq-frame', 'PQ2 text cells have maxLength',
    'placeholder:i,"aria-label":n,onFocus:x=>x.target.select()',
    U('placeholder:i,maxLength:r==="text"&&!d?n===c("備註","Note")?500:n===c("名稱","Name")?100:40:void 0,"aria-label":n,onFocus:x=>x.target.select()'));
  frameSrcFix('af2-seq-frame', 'PQ2 chart rename field has maxLength',
    '{ref:k,className:"inline-name",', '{ref:k,maxLength:100,className:"inline-name",');
  frameSrcFix('af2-seq-frame', 'PQ2 step label field has maxLength',
    '(0,m.jsx)("input",{ref:k,value:v,', '(0,m.jsx)("input",{ref:k,maxLength:40,value:v,');
}
// with 200 rows, the buttons that add a row say they cannot (pressing one still gives the notice from Vt)
function seqRowLimit(f) {
  let doc; try { doc = f.contentDocument; } catch { return; }
  if (!doc || doc.__v2fRowLimit) return; doc.__v2fRowLimit = true;
  const ADD = /^(新增電源軌|新增訊號|新增控制訊號|複製一列（同一觸發點）|Add rail|Add signal|Add control signal|Duplicate row \(same trigger\))/;
  let busy = false;
  const mark = () => {
    if (busy) return; busy = true;
    const full = doc.querySelectorAll('.tbl-wrap tbody tr:not(.sub)').length >= 200;
    for (const b of doc.querySelectorAll('button')) {
      const name = (b.getAttribute('aria-label') || b.textContent || '').trim();
      if (!ADD.test(name)) continue;
      if (full && b.getAttribute('aria-disabled') !== 'true') { b.setAttribute('aria-disabled', 'true'); b.dataset.v2fTitle = b.title || ''; b.title = tr('已達 200 列上限，請先刪除不需要的列', 'The 200-row limit is reached; delete rows first'); }
      else if (!full && b.getAttribute('aria-disabled') === 'true' && b.dataset.v2fTitle !== undefined) { b.removeAttribute('aria-disabled'); b.title = b.dataset.v2fTitle; delete b.dataset.v2fTitle; }
    }
    busy = false;
  };
  new MutationObserver(() => requestAnimationFrame(mark)).observe(doc.body, { childList: true, subtree: true });
  mark();
}
function watchSeqLimit() {
  const f = document.getElementById('af2-seq-frame'); if (!f || f.dataset.v2fRowLimit) return;
  f.dataset.v2fRowLimit = '1';
  f.addEventListener('load', () => seqRowLimit(f));
  if (f.contentDocument?.readyState === 'complete' && f.contentDocument.querySelector('.tbl-wrap')) seqRowLimit(f);
}
new MutationObserver(watchSeqLimit).observe(document.body, { childList: true, subtree: true });
window.afSeqRowLimit = { attach: watchSeqLimit };
