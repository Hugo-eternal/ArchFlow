/**
 * @patch FQ29
 * @title 流程圖：系統剪貼簿是別處複製的文字時，Ctrl＋V 不再貼出先前在流程圖裡複製的圖形
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ29 (flowchart audit 2026-12-14): Ctrl+C in the flowchart kept the shapes in the editor only (the key was taken, the
 * system clipboard was left as it was), and Ctrl+V pasted those shapes whatever the clipboard held: after copying a list
 * of steps from a document, Ctrl+V added the 3 shapes copied earlier.
 * Ctrl+C now also puts the shapes' text on the system clipboard with a mark of this copy (a custom type, read back by
 * the paste). Ctrl+V pastes the shapes only when the clipboard holds that mark, or nothing that could be pasted (when
 * the browser refused the copy); with other text it says what Ctrl+V does in a flowchart instead. Text pasted while a
 * step is selected still names that step (UX18). */
const FLOW_COPY_TYPE = 'application/x-archflow-flow';
function flowCopyInstall(w) {
  const d = w.document;
  // Ctrl+C (the editor, below): the shapes copied go to the system clipboard as their text, with this copy's mark
  w.af2Copy = clip => {
    const key = Math.random().toString(36).slice(2), text = (clip?.nodes || []).map(n => n.text).filter(Boolean).join('\n') || ' ';
    const put = e => { e.clipboardData.setData('text/plain', text); e.clipboardData.setData(FLOW_COPY_TYPE, key); e.preventDefault(); e.stopImmediatePropagation(); };
    d.addEventListener('copy', put, true);
    let ok = false;
    try { ok = d.execCommand('copy'); } catch { /* refused */ } finally { d.removeEventListener('copy', put, true); }
    w.af2CopyKey = ok ? key : null;                                 // null: the clipboard could not be written
  };
  // Ctrl+V: are the shapes the editor holds what the clipboard holds?
  w.af2Ours = e => {
    const c = e.clipboardData;
    if (!c || w.af2CopyKey == null) return true;
    const mark = c.getData(FLOW_COPY_TYPE);
    if (mark) return mark === w.af2CopyKey;
    return ![...c.types].some(t => t === 'text/plain' || t === 'text/html' || t === 'Files');
  };
}
FLOW_FRAME_INSTALLS.push(flowCopyInstall);
frameSrcFix('af2-flow-frame', 'FQ29 Ctrl+C marks the system clipboard',
  'Qo()&&(u.preventDefault(),nt(r(',
  'Qo()&&(u.preventDefault(),window.af2Copy?.(Zo.current),nt(r(');
frameSrcFix('af2-flow-frame', 'FQ29 Ctrl+V pastes the shapes only when they are on the clipboard',
  'Zo.current&&(u.preventDefault(),Ko())',
  'Zo.current&&(window.af2Ours?.(u)===!1?u.target.dataset?.afIme||(u.preventDefault(),nt(r("' +
  U('剪貼簿裡是別處複製的文字；流程圖的 Ctrl＋V 只貼上在這裡用 Ctrl＋C 複製的圖形。要改步驟文字，請選取步驟後直接輸入或貼上。') +
  '","The clipboard holds text copied elsewhere; Ctrl+V in a flowchart pastes only shapes copied here with Ctrl+C. To change a step text, select the step and type or paste."))):(u.preventDefault(),Ko()))');
