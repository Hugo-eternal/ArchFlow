/**
 * @patch PQ5
 * @title 上電時序：刪除列的「已刪除…［復原］」通知在復原／重做或之後再修改時關閉，按下時只復原那次刪除
 * @layer shell
 * @anchor editor .af2-toasts
 */
/* PQ5 (power-sequence audit 2026-12-14; AQ19 in the sequence editor): after a row was deleted, Ctrl+Z undid the deletion
 * but the 「已刪除…［復原］」 notice stayed, and its 「復原」 then undid the step before (a rename); after a deletion and a
 * rename, the notice's 「復原」 undid the rename. The editor's undo (at), redo (Kt) and every new history step (R) now
 * close the shell's undo notices (39h, window.afUndoToasts) as the engine's af:history does. The notice is shown after
 * the deletion has been rendered (one task later) and remembers its history step: its 「復原」 acts only while that step
 * is still the latest one of the same design. */
frameSrcFix('af2-seq-frame', 'PQ5 undo notice remembers its step',
  'ha.toast({text:w.text,undo:w.undo?()=>window.afSeqApi?.undo():null})',
  'w.undo?setTimeout(()=>{const af2H=C.current,af2T=af2H.past.at(-1);ha.toast({text:w.text,undo:()=>{C.current===af2H&&af2T&&af2H.past.at(-1)===af2T&&window.afSeqApi?.undo()}})},0):ha.toast({text:w.text,undo:null})');
frameSrcFix('af2-seq-frame', 'PQ5 a new step closes undo notices',
  'R=(0,X.useCallback)(w=>{C.current.past.push(w)',
  'R=(0,X.useCallback)(w=>{Ut&&queueMicrotask(()=>window.parent.afUndoToasts?.close()),C.current.past.push(w)');
frameSrcFix('af2-seq-frame', 'PQ5 undo and redo close undo notices',
  'at=()=>{let w=C.current;w.past.length&&',
  'at=()=>{let w=C.current;Ut&&window.parent.afUndoToasts?.close();w.past.length&&');
frameSrcFix('af2-seq-frame', 'PQ5 redo closes undo notices',
  'Kt=()=>{let w=C.current;w.future.length&&',
  'Kt=()=>{let w=C.current;Ut&&window.parent.afUndoToasts?.close();w.future.length&&');
