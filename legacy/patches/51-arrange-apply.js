/**
 * @patch UX14
 * @title 「整理預覽」的「確認套用」「保留原圖」固定在視窗底部，不必捲動就看得到
 * @layer engine
 */
/* UX14 (critique 2026-12-08 A2): the 整理預覽 dialog says 「原圖保留，確認後才套用」 in its header, but at 1440 × 900 its
 * 確認套用（可復原） button was below the fold (top at 895 px) under the metrics and notes, so the dialog read like a
 * preview with only 「關閉」. The bottom row (summary, 下載比較紀錄, 保留原圖, 確認套用) now sticks to the bottom of the dialog
 * while the content scrolls. */
{
  const css = document.createElement('style');
  css.textContent = '#v4Dialog .v4-bottom{position:sticky;bottom:0;z-index:3;background:#fff;box-shadow:0 -1px 0 #E1E7EE,0 -8px 16px -12px rgba(20,32,44,.25);padding-top:12px;padding-bottom:12px;margin-bottom:-1px}';
  document.head.append(css);
}
window.afArrangeApply = { visible: () => { const b = document.getElementById('v4Apply'); if (!b) return false; const r = b.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; } };
