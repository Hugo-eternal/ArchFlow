/**
 * @patch VS27
 * @title 流程圖、上電時序、魚骨圖編輯器框架內的對話框：Tab／Shift+Tab 在對話框內循環，不再跑到背後的殼層按鈕
 * @layer shell
 * @anchor editor .af2-appbar
 */
/* VS27 focus-trap audit (2026-12-11, export dialogs of the five design types and the 加入／取代 dialog): a modal
 * dialog inside an editor frame is modal only for that frame. Tab past its last control left the frame and walked
 * through the shell's app bar behind the open dialog (ArchFlow, project name, design menu, 新建, 開啟, 匯出…), where
 * Esc then went to the shell instead of the dialog. The architecture and schedule dialogs are in the app document
 * itself and keep the focus (the browser's own stop is the only other one). Here: with a modal dialog open in the
 * flowchart, power-sequence or fishbone frame (dialog:modal, or [role=dialog][aria-modal=true]), Tab from its last
 * control goes to its first and Shift+Tab from its first to its last. */
const MODAL_FRAME_IDS = ['af2-flow-frame', 'af2-seq-frame', 'af2-fish-frame'];
function frameModalTabbables(dlg) {
  const radioSeen = new Set();
  return [...dlg.querySelectorAll('a[href],button,input,select,textarea,summary,iframe,[tabindex]')].filter(e => {
    if (e.disabled || e.tabIndex < 0 || e.closest('[inert]')) return false;
    // not getClientRects: the content of a closed <details> keeps its boxes (content-visibility), but is no Tab stop
    if (!e.checkVisibility({ visibilityProperty: true })) return false;
    if (e.type === 'radio' && e.name) {             // a radio group is one Tab stop: its checked button (or the first)
      if (radioSeen.has(e.name)) return false;
      const group = [...dlg.querySelectorAll('input[type=radio]')].filter(r => r.name === e.name);
      if ((group.find(r => r.checked) || group[0]) !== e) return false;
      radioSeen.add(e.name);
    }
    return true;
  });
}
function frameModalTab(ev) {
  if (ev.key !== 'Tab' || ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return;
  const doc = ev.currentTarget.document;
  const dlg = [...doc.querySelectorAll('dialog:modal,[role=dialog][aria-modal=true]')].find(d => d.getClientRects().length);
  if (!dlg) return;
  const list = frameModalTabbables(dlg); if (!list.length) return;
  const a = doc.activeElement, first = list[0], last = list.at(-1);
  if (!dlg.contains(a)) { ev.preventDefault(); first.focus(); return; }
  if (ev.shiftKey ? a === first : a === last) { ev.preventDefault(); (ev.shiftKey ? last : first).focus(); }
}
function installFrameModalTab(f) {
  try { const w = f.contentWindow; if (w && !w.__v2fModalTab) { w.__v2fModalTab = true; w.addEventListener('keydown', frameModalTab, true); } } catch { /* not ready */ }
}
function watchModalFrames() {
  for (const id of MODAL_FRAME_IDS) {
    const f = document.getElementById(id); if (!f) continue;
    if (!f.__v2fModalTabLoad) { f.__v2fModalTabLoad = true; f.addEventListener('load', () => installFrameModalTab(f)); }   // a new page in the frame
    installFrameModalTab(f);
  }
}
new MutationObserver(watchModalFrames).observe(document.body, { childList: true, subtree: true });
window.afFrameModalTab = { install: watchModalFrames, tabbables: frameModalTabbables };
