/**
 * @patch PQ32
 * @title 上電時序的鍵盤與報讀：圖表之間的分隔線可聚焦並用 ↑↓ 調高度（aria-valuenow）；圖表外框有 role 與名稱；「新增訊號／顯示／範本」選單可用方向鍵進出
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ32 (power-sequence audit 2026-12-14): keyboard and screen-reader details of the editor.
 * - The splitter between the chart and the table was role=separator but could not be focused and had no value, so the
 *   table's height could not be changed from the keyboard. It is focusable now, ↑／↓ make the table 20 px taller or
 *   shorter (Shift: 60), within the same limits as dragging, and it reports the height (aria-valuenow, min, max).
 * - The chart's frame (.tl-wrap) could be reached with Tab (it scrolls) but had no role or name: role=group, 「時序圖」.
 * - The menus 新增訊號 ▾, 顯示 and 範本 had role=menuitem items that the arrow keys could not reach. ↓／↑ on a menu
 *   button opens it at the first／last item; in the menu ↑↓ Home End move, Esc closes it and gives the focus back to its
 *   button, as does picking an item that does not move the focus elsewhere; the buttons say aria-haspopup=menu. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ32 splitter keys and value',
    'onPointerDown:lt})',
    'onPointerDown:lt,tabIndex:0,"aria-valuenow":M,"aria-valuemin":160,"aria-valuemax":Math.max(160,innerHeight-260),onKeyDown:af2K=>{(af2K.key==="ArrowUp"||af2K.key==="ArrowDown")&&(af2K.preventDefault(),q.current=!0,V(af2H=>Math.max(160,Math.min(innerHeight-260,af2H+(af2K.key==="ArrowUp"?1:-1)*(af2K.shiftKey?60:20)))))}})');
  frameSrcFix('af2-seq-frame', 'PQ32 chart frame role and name',
    '{className:"tl-wrap",ref:a,', U('{className:"tl-wrap",ref:a,role:"group","aria-label":c("時序圖","Timing chart"),'));
}
function seqMenuKeys(f) {
  let doc; try { doc = f.contentDocument; } catch { return; }
  if (!doc || doc.__v2fMenuKeys) return; doc.__v2fMenuKeys = true;
  const parts = t => { const wrap = t?.closest?.('.menu-wrap'); if (!wrap) return null; return { wrap, trigger: wrap.querySelector(':scope > button[aria-expanded]'), menu: wrap.querySelector('[role=menu]') }; };
  const items = menu => [...menu.querySelectorAll('[role^=menuitem]:not(:disabled)')];
  doc.addEventListener('keydown', e => {
    const p = parts(e.target); if (!p || !p.trigger) return;
    if (e.target === p.trigger && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault(); e.stopPropagation();
      if (!p.menu) p.trigger.click();
      requestAnimationFrame(() => { const m = p.wrap.querySelector('[role=menu]'); if (!m) return; const it = items(m); (e.key === 'ArrowUp' ? it.at(-1) : it[0])?.focus(); });
    } else if (p.menu?.contains(e.target)) {
      const it = items(p.menu), i = it.indexOf(e.target);
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault(); e.stopPropagation();
        it[e.key === 'Home' ? 0 : e.key === 'End' ? it.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length]?.focus();
      } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); p.trigger.click(); p.trigger.focus(); }
    }
  }, true);
  doc.addEventListener('click', e => {
    const p = parts(e.target); if (!p?.menu?.contains(e.target)) return;
    requestAnimationFrame(() => requestAnimationFrame(() => { if ((doc.activeElement === doc.body || !doc.activeElement) && p.trigger.isConnected) p.trigger.focus(); }));
  }, true);
  const mark = () => { for (const b of doc.querySelectorAll('.menu-wrap > button[aria-expanded]')) if (b.getAttribute('aria-haspopup') !== 'menu') b.setAttribute('aria-haspopup', 'menu'); };
  new MutationObserver(mark).observe(doc.body, { childList: true, subtree: true }); mark();
}
function watchSeqMenus() {
  const f = document.getElementById('af2-seq-frame'); if (!f || f.dataset.v2fMenuKeys) return;
  f.dataset.v2fMenuKeys = '1';
  f.addEventListener('load', () => seqMenuKeys(f));
  if (f.contentDocument?.readyState === 'complete' && f.contentDocument.querySelector('.tbl-wrap')) seqMenuKeys(f);
}
new MutationObserver(watchSeqMenus).observe(document.body, { childList: true, subtree: true });
window.afSeqMenuKeys = { attach: watchSeqMenus };
