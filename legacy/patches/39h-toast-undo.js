/**
 * @patch AQ19
 * @title 復原或重做之後，關閉殼層通知裡帶「復原」按鈕的通知（例如「已刪除 1 個方塊［復原］」）
 * @layer shell
 * @anchor editor .af2-toasts
 */
// AQ19: after Delete the shell shows 「已刪除 1 個方塊［復原］」. Pressing Ctrl+Z already undid the deletion but the notice
// stayed, and its 「復原」 then undid the step before it (a move, say). The engine's undo / redo send 'af:history'
// (L330–331); notices that offer 「復原」 describe a step that is no longer the latest, so they are closed with the
// shell's own close button (the shell keeps its state). Other notices stay.
function closeUndoToasts() {
  for (const t of document.querySelectorAll('.af2-toasts .af2-toast')) {
    const act = t.querySelector('.af2-toast-action');
    if (act && /^(復原|Undo)$/i.test(act.textContent.trim())) t.querySelector('.af2-toast-close')?.click();
  }
}
window.addEventListener('af:history', closeUndoToasts);
window.afUndoToasts = { close: closeUndoToasts };
