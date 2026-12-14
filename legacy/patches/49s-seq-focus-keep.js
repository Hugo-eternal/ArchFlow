/**
 * @patch PQ16
 * @title 上電時序：刪除列、上移到頂／下移到底、圖上改名結束後，焦點留在合理的位置，不再掉到頁面
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ16 (power-sequence audit 2026-12-14): the focus fell to the editor's <body> after a row was deleted with its 刪除
 * button (the row is gone), after 上移 moved a row to the top (the button became disabled) and after renaming on the
 * chart with Enter (the inline field is gone); Esc there left it on the toolbar's container. Keyboard users then had to
 * Tab from the start. After a key or a click in the editor, when the focus has been lost (to the body or a container
 * that is not a control) because the control it was on went away, it moves to:
 * - a deleted row's button → the same button of the row now in its place, or of the row before when it was the last;
 * - a disabled button (上移 at the top, 下移 at the bottom) → the next enabled button of the same cell (or the one before);
 * - the chart's rename field, closed with Enter or Esc → the name cell of the selected row in the table.
 * A click that only moves the focus away (on the chart, say) is left alone: the control is still there. */
function seqFocusKeep(f) {
  let doc; try { doc = f.contentDocument; } catch { return; }
  if (!doc || doc.__v2fFocusKeep) return; doc.__v2fFocusKeep = true;
  const rows = () => [...doc.querySelectorAll('.tbl-wrap tbody tr:not(.sub)')];
  const lost = a => !a || a === doc.body || !a.matches('input,select,textarea,button,a[href],[contenteditable=true],[tabindex]:not([tabindex="-1"])');
  let ctx = null;
  doc.addEventListener('focusin', e => {
    const el = e.target, tr = el.closest?.('.tbl-wrap tbody tr:not(.sub)'), td = el.closest?.('td');
    ctx = { el, label: el.getAttribute?.('aria-label'), td, row: tr ? rows().indexOf(tr) : -1, col: tr && td ? [...tr.children].indexOf(td) : -1, inline: !!el.classList?.contains('inline-name') };
  }, true);
  const restore = (c, byKey) => {
    if (!c || !lost(doc.activeElement)) return;
    let t = null;
    if (c.inline) { if (byKey && !c.el.isConnected) t = doc.querySelector('.tbl-wrap tbody tr.is-sel:not(.sub) input.cell'); }
    else if (c.el.isConnected && c.el.disabled && c.td) {
      const bs = [...c.td.querySelectorAll('button')], i = bs.indexOf(c.el);
      t = bs.slice(i + 1).find(b => !b.disabled) || bs.slice(0, i).reverse().find(b => !b.disabled);
    } else if (!c.el.isConnected && c.row >= 0) {
      const all = rows(), r = all[c.row] || all[c.row - 1];
      t = r && (c.label && r.querySelector(`[aria-label="${CSS.escape(c.label)}"]:not(:disabled)`) || r.children[c.col]?.querySelector('button:not(:disabled),input,select'));
    }
    t?.focus();
  };
  const later = byKey => { const c = ctx; requestAnimationFrame(() => requestAnimationFrame(() => restore(c, byKey))); };
  doc.addEventListener('keydown', e => { if (['Enter', ' ', 'Escape', 'Delete', 'Backspace'].includes(e.key)) later(true); }, true);
  doc.addEventListener('click', () => later(false), true);
}
function watchSeqFocus() {
  const f = document.getElementById('af2-seq-frame'); if (!f || f.dataset.v2fFocusKeep) return;
  f.dataset.v2fFocusKeep = '1';
  f.addEventListener('load', () => seqFocusKeep(f));
  if (f.contentDocument?.readyState === 'complete' && f.contentDocument.querySelector('.tbl-wrap')) seqFocusKeep(f);
}
new MutationObserver(watchSeqFocus).observe(document.body, { childList: true, subtree: true });
window.afSeqFocusKeep = { attach: watchSeqFocus };
