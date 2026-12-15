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
const SPLIT_MIN = 760;
let wasSplit = false, splitAutoCollapsed = false, wasEditorAtSplit = false;

function isSplitWidth() { return innerWidth >= SPLIT_MIN && innerWidth < NARROW_MIN; }
function getInspectorAside() { return document.querySelector('.layout > aside'); }
function hasInspector() {
  return !document.body.matches('.af2-seq,.af2-flow,.af2-fish') && !!getInspectorAside();
}

function setSplitInspectorCollapsed(aside, collapsed, isAuto) {
  if (!aside) return;
  if (typeof panelState !== 'undefined') panelState.collapsed = collapsed;
  aside.classList.toggle('inspector-collapsed', collapsed);
  aside.classList.toggle('mobile-open', !collapsed && isSplitWidth());
  document.getElementById('toggleInspector')?.setAttribute('aria-expanded', String(!collapsed));
  splitAutoCollapsed = isAuto ? collapsed : false;
}

function syncSplitDrawer(onResize) {
  const split = isSplitWidth();
  const inspAvailable = hasInspector();
  const inEditor = typeof projectMeta !== 'undefined' && projectMeta.started;
  document.body.classList.toggle('v2f-split-screen', split && inspAvailable);
  const aside = getInspectorAside();
  const enteredSplit = onResize && split && !wasSplit;
  const enteredEditorAtSplit = split && inEditor && !wasEditorAtSplit;
  if ((enteredSplit || enteredEditorAtSplit) && inspAvailable && aside && !aside.classList.contains('inspector-collapsed')) {
    // Entering 760–1023 px split-screen (e.g. half-screen beside Datasheet PDF): collapse inspector into overlay drawer so canvas gets full width
    setSplitInspectorCollapsed(aside, true, true);
  }
  if (onResize && !split && wasSplit && aside) {
    aside.classList.remove('mobile-open');
    if (splitAutoCollapsed && innerWidth >= NARROW_MIN && aside.classList.contains('inspector-collapsed')) {
      setSplitInspectorCollapsed(aside, false, false);
    }
    splitAutoCollapsed = false;
  }
  wasSplit = split;
  wasEditorAtSplit = split && inEditor;
  // Status bar quick drawer toggle button in split-screen mode (only for designs that have an inspector)
  const bar = document.querySelector('.af2-status');
  if (bar) {
    let btn = bar.querySelector(':scope > .v2f-split-insp');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'v2f-split-insp';
      btn.addEventListener('pointerdown', ev => ev.stopPropagation());
      btn.addEventListener('click', () => {
        const a = getInspectorAside(); if (!a || !hasInspector()) return;
        const open = a.classList.contains('inspector-collapsed');
        setSplitInspectorCollapsed(a, !open, false);
        syncSplitDrawer(false);
      });
      const hint = bar.querySelector(':scope > .v2f-narrow-hint');
      if (hint) hint.after(btn); else bar.prepend(btn);
    }
    const open = !!aside && !aside.classList.contains('inspector-collapsed');
    btn.hidden = !(split && inspAvailable);
    const label = open ? tr('收合屬性', 'Hide panel') : tr('屬性抽屜', 'Inspector');
    if (btn.textContent !== label) btn.textContent = label;
    btn.setAttribute('aria-expanded', String(open));
  }
}

function narrowSync(onResize) {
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
  syncSplitDrawer(onResize === true);
}
onBodyChange(() => narrowSync(false));
addEventListener('resize', () => narrowSync(true));
document.getElementById('toggleInspector')?.addEventListener('click', () => { splitAutoCollapsed = false; }, true);
// Dismiss overlay inspector drawer on empty-canvas click in 760–1023 px split-screen
document.addEventListener('pointerdown', ev => {
  if (!isSplitWidth() || !hasInspector()) return;
  const aside = getInspectorAside();
  if (!aside || aside.classList.contains('inspector-collapsed')) return;
  if (aside.contains(ev.target) || ev.target.closest?.('.v2f-split-insp,#toggleInspector,.block,.graph-time-label,.graph-edge-hit,.af2-selbar,.af2-menu,.af2-tips')) return;
  if (ev.target.closest?.('#view')) {
    setSplitInspectorCollapsed(aside, true, false);
    syncSplitDrawer(false);
  }
});
{
  const css = document.createElement('style'); css.id = 'v2f-narrow-css';
  css.textContent = '.v2f-narrow-hint{color:#7A4B12;background:#F7EBDD;border-radius:4px;padding:3px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto}'
    + '.v2f-narrow-hint[hidden],.v2f-split-insp[hidden]{display:none!important}'
    + '.v2f-split-insp{display:inline-flex!important;align-items:center;height:24px!important;min-height:24px!important;padding:0 8px!important;border:1px solid var(--af-rule)!important;border-radius:5px!important;background:var(--af-sheet)!important;color:var(--af-text)!important;font:500 12px/1 var(--af-ui)!important;cursor:pointer;white-space:nowrap;flex:0 0 auto}'
    + '.v2f-split-insp:hover{background:var(--af2-hover)!important}'
    // 760–1023 px split-screen overlay drawer: strictly target .layout > aside (never .af2-tips which is also an <aside>!)
    + '@media (min-width:760px) and (max-width:1023px){'
    + 'body.v2f-split-screen .layout{position:relative}'
    + 'body.v2f-split-screen:not(.af2-seq):not(.af2-flow):not(.af2-fish) .layout>aside:not(.inspector-collapsed){position:absolute!important;right:0!important;top:0!important;bottom:0!important;width:min(336px,82vw)!important;max-width:82vw!important;z-index:700!important;box-shadow:-10px 0 32px rgba(15,24,33,.22)!important;border-left:1px solid var(--af-rule)!important}'
    + 'body.v2f-split-screen:not(.af2-seq):not(.af2-flow):not(.af2-fish) .layout>aside.inspector-collapsed{display:none!important}'
    + '}'
    + '@media (max-width:720px){.af2-appbar .af2-ver{display:none!important}'
    + '.af2-appbar .af2-crumbs{flex-shrink:1!important;min-width:0!important;overflow:hidden}'
    + '.af2-appbar .af2-project-name{min-width:3em!important;flex-shrink:1}'
    + '.af2-appbar .af2-design-trigger{min-width:0;flex-shrink:1}'
    + '.af2-appbar .af2-design-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.af2-appbar .af2-actions .af2-btn.primary>span{display:none}'
    + '.af2-appbar .af2-actions .af2-btn.primary{padding-left:8px!important;padding-right:8px!important}}';
  document.head.append(css);
}
narrowSync(true);
window.afNarrow = { sync: narrowSync, min: NARROW_MIN, splitMin: SPLIT_MIN, isSplit: isSplitWidth };
