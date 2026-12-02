/**
 * @patch AU8
 * @title 窄視窗：支援 1024 px 以上；更窄時狀態列提示「建議至少 1024 px」，720 px 以下應用列縮減，儲存／開啟／匯出不被擠出畫面
 * @layer shell
 * @anchor editor .af2-appbar .af2-actions
 * @anchor editor .af2-appbar .af2-crumbs
 * @anchor editor .af2-status
 */
/* AU8 (impeccable audit 2026-11-30; user decision 2026-12-02: support 1024 px and wider, hint when narrower).
   Below about 650 px the app bar was wider than the window and the save and export buttons went off screen.
   Below 1024 px the status bar now says the window is narrow (the properties panel then covers the canvas as a
   drawer); below 720 px the app bar drops the version badge, lets the project / design names shrink with an
   ellipsis and shows the save button as an icon; the action buttons keep their names as aria-label / title (the
   shell's hidden labels had left them nameless), so 儲存, 開啟 and 匯出
   stay reachable down to 480 px. The shell's React state is not touched. */
const NARROW_MIN = 1024;
function narrowSync() {
  const bar = document.querySelector('.af2-status'); if (!bar) return;
  const narrow = innerWidth < NARROW_MIN;
  let hint = bar.querySelector(':scope > .v2f-narrow-hint');
  if (!hint) {
    hint = document.createElement('span'); hint.className = 'v2f-narrow-hint';
    hint.setAttribute('role', 'note');
    const kind = bar.querySelector('.af2-status-kind'); kind ? kind.after(hint) : bar.prepend(hint);
  }
  const text = tr('視窗較窄：建議寬度至少 1024 px', 'Narrow window: 1024 px or wider recommended');
  if (hint.textContent !== text) hint.textContent = text;
  if (hint.hidden === narrow) hint.hidden = !narrow;
  // the shell hides the button labels when the bar is narrow, which also removed their accessible names
  for (const btn of document.querySelectorAll('.af2-appbar .af2-actions button')) { const label = btn.textContent.trim(); if (label && btn.getAttribute('aria-label') !== label) { btn.setAttribute('aria-label', label); if (!btn.title) btn.title = label; } }
}
new MutationObserver(narrowSync).observe(document.body, { childList: true, subtree: true });
addEventListener('resize', narrowSync);
{
  const css = document.createElement('style'); css.id = 'v2f-narrow-css';
  css.textContent = '.v2f-narrow-hint{color:#7A4B12;background:#F7EBDD;border-radius:4px;padding:3px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto}'
    + '.v2f-narrow-hint[hidden]{display:none!important}'
    + '@media (max-width:720px){.af2-appbar .af2-ver{display:none!important}'
    + '.af2-appbar .af2-crumbs{flex-shrink:1!important;min-width:0!important;overflow:hidden}'
    + '.af2-appbar .af2-project-name{min-width:3em!important;flex-shrink:1}'
    + '.af2-appbar .af2-design-trigger{min-width:0;flex-shrink:1}'
    + '.af2-appbar .af2-design-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.af2-appbar .af2-actions .af2-btn.primary>span{display:none}'
    + '.af2-appbar .af2-actions .af2-btn.primary{padding-left:8px!important;padding-right:8px!important}}';
  document.head.append(css);
}
narrowSync();
window.afNarrow = { sync: narrowSync, min: NARROW_MIN };
