/**
 * @patch UX12
 * @title 上電時序：時序表預設較高（約編輯區的 42%），分隔線有可拖曳的把手；在圖上點選一列時，時序表自動捲到那一列並短暫標示
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* UX12 (critique 2026-12-08 P1): editing happens in the timing table, but it opened 200 px tall (about 3 of 12 rows),
 * the splitter above it had no visible grip, and clicking a waveform selected its row without scrolling the table to
 * it. Now: the table gets at least about 42 % of the editor's height when it has the rows for it (the editor's own
 * sizing, in its source; it used to give the chart everything but 200 px),
 * the splitter shows a grip, and when the selected row changes while the pointer is not in the table, the table
 * scrolls the row into view and highlights it briefly. */
// the editor sizes the table itself (chart first, the table at least 200 px): give the table at least ~42 % when it
// has that many rows to show
frameSrcFix('af2-seq-frame', 'UX12 taller table', 'Cd=ee-w2>=Cr-40?Math.min(w2,ee-160):Math.max(200,Math.min(w2,ee-Math.min(Cr,ee-200),ee-160))',
  'Cd=ee-w2>=Cr-40?Math.min(w2,ee-160):Math.max(Math.min(w2,Math.round(ee*.42)),200,Math.min(w2,ee-Math.min(Cr,ee-200),ee-160))');
function seqTableFollow(f) {
  let doc; try { doc = f.contentDocument; } catch { return; }
  if (!doc || doc.__v2fSeqTable) return; doc.__v2fSeqTable = true;
  const css = doc.createElement('style');
  css.textContent = '.splitter{position:relative}.splitter::after{content:"";position:absolute;left:50%;top:50%;width:40px;height:3px;border-radius:2px;background:#9FB3C8;translate:-50% -50%;pointer-events:none}' +
    '.splitter:hover::after{background:#2B5C8A}tr.v2f-flash>td{animation:v2f-flash 1.2s ease-out}@keyframes v2f-flash{0%{background:#DCE8F5}100%{background:transparent}}' +
    '@media (prefers-reduced-motion:reduce){tr.v2f-flash>td{animation:none}}';
  doc.head.append(css);
  /* PQ13 (power-sequence audit 2026-12-14): inTable was set only by pointerdown, so after one click in the table the
   * ↑↓ keys moved the selection to rows 7-11 out of sight (scrollTop stayed 0). A key now counts as not in the table:
   * the selected row is scrolled into view by the least amount (no centring, no flash: the keys move one row at a time). */
  let inTable = false, byKey = false, last = null;
  doc.addEventListener('pointerdown', e => { inTable = !!e.target.closest?.('.tbl-wrap'); byKey = false; }, true);
  doc.addEventListener('keydown', () => { inTable = false; byKey = true; }, true);
  new MutationObserver(() => {
    const row = doc.querySelector('.tbl-wrap tbody tr.is-sel:not(.sub)'); if (!row || row === last) { if (!row) last = null; return; }
    last = row; if (inTable) return;
    const wrap = row.closest('.tbl-wrap'), r = row.getBoundingClientRect(), w = wrap.getBoundingClientRect(), head = wrap.querySelector('thead')?.getBoundingClientRect().height || 0;
    if (byKey) {
      if (r.top < w.top + head) wrap.scrollTop += r.top - w.top - head;
      else if (r.bottom > w.bottom) wrap.scrollTop += r.bottom - w.bottom;
      return;
    }
    if (r.top < w.top + head || r.bottom > w.bottom) wrap.scrollTop += r.top - w.top - head - (w.height - head - r.height) / 2;
    row.classList.remove('v2f-flash'); void row.offsetWidth; row.classList.add('v2f-flash');
  }).observe(doc.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
}
function watchSeqFrame() {
  const f = document.getElementById('af2-seq-frame'); if (!f || f.dataset.v2fSeqTable) return;
  f.dataset.v2fSeqTable = '1';
  f.addEventListener('load', () => seqTableFollow(f));
  if (f.contentDocument?.readyState === 'complete' && f.contentDocument.querySelector('.tbl-wrap')) seqTableFollow(f);
}
new MutationObserver(watchSeqFrame).observe(document.body, { childList: true, subtree: true });   // PQ36: the frame is always inserted later, so no call at start
