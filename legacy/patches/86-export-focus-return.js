/**
 * @patch VS24
 * @title 關閉匯出對話框後焦點回到「匯出」按鈕（流程圖、上電時序、魚骨圖的對話框在各自的編輯器框架內；專案時程在引擎 L706 修正）
 * @layer shell
 * @anchor editor .af2-appbar .af2-actions
 */
/* VS24 keyboard audit (2026-12-10): after Esc (or Cancel, or a download) closed an export dialog, keyboard focus was
 * lost: in the flowchart, power-sequence and fishbone editors it landed on the editor frame's <body> (their dialogs
 * live in the frame, so the browser's own return goes to whatever the frame had focused), and in the project schedule
 * on the page body (fixed in the engine, L706). The architecture export already returned to the 匯出 button.
 * Here: when the shell's 匯出 opens a dialog inside the editor frame and the person dismisses it (Esc, ×, 取消), the
 * button gets the focus back, unless the focus has already moved elsewhere. */
function exportFocusReturn(e) {
  const btn = e.target.closest?.('.af2-appbar .af2-actions button');
  if (!btn || !/^(匯出|Export)$/.test(btn.textContent.trim())) return;
  const frame = [...document.querySelectorAll('#af2-flow-frame,#af2-seq-frame,#af2-fish-frame')].find(f => f.getClientRects().length);
  const doc = frame?.contentDocument; if (!doc) return;
  const shown = () => [...doc.querySelectorAll('dialog[open],[role=dialog]')].some(d => d.getClientRects().length);
  // only when the dialog is dismissed (Esc, ×, 取消): a copy or download closes it too and then writes to the clipboard,
  // which needs the frame to keep the focus
  let dismissed = false;
  const onKey = ev => { if (ev.key === 'Escape') dismissed = true; };
  const onClick = ev => { const b = ev.target.closest?.('button'); if (b && /^(×|✕|關閉|取消|Close|Cancel)/.test((b.getAttribute('aria-label') || b.title || b.textContent).trim())) dismissed = true; };
  doc.addEventListener('keydown', onKey, true); doc.addEventListener('click', onClick, true);
  let seen = shown();                                   // some editors open it before this click handler runs
  const stop = () => { mo.disconnect(); doc.removeEventListener('keydown', onKey, true); doc.removeEventListener('click', onClick, true); };
  const mo = new MutationObserver(() => {
    if (shown()) { seen = true; return; }
    if (!seen) return;
    stop();
    const a = doc.activeElement;
    // FQ1: the flowchart's input-method field (53) is the frame's own resting place, like its body
    if (dismissed && (!a || a === doc.body || a.id === 'afImeProxy') && btn.isConnected && btn.getClientRects().length) btn.focus();
  });
  mo.observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'hidden', 'class', 'style'] });
  requestAnimationFrame(() => { if (shown()) seen = true; });
  setTimeout(() => { if (shown()) seen = true; else if (!seen) stop(); }, 1500);   // no dialog came: stop watching
}
// on window: it runs before 56d's document listener, which stops the click to open the fishbone's own dialog
window.addEventListener('click', exportFocusReturn, true);
window.afExportFocusReturn = exportFocusReturn;
