/**
 * @patch VS28
 * @title 殼層的說明、指令面板與小工具視窗：Tab／Shift+Tab 留在視窗內，不再走到背後的應用列（Esc 因此仍能關閉它們）
 * @layer shell
 * @anchor editor .af2-appbar .af2-actions
 */
/* VS28 focus-trap audit (2026-12-11, the shell's own overlays): the help sheet (說明與快速鍵), the command palette
 * (Ctrl+K) and the tool windows (小工具: PCB, EDID, Pattern…) are [role=dialog][aria-modal=true] divs, not native
 * <dialog>s, and nothing kept the focus in them: Tab past the last control walked into the app bar and the editor
 * behind, where Esc no longer reached the sheet (it stayed open). The tool windows are an iframe each, so the edge is
 * inside the tool page, where the shell's document never sees the key. Here: Tab in the app document wraps inside the
 * topmost shell modal (an iframe is one stop, entered at its first or last control), and the tool pages hand the
 * focus back to the window at their own first and last control. Native <dialog>s (export, 加入／取代) keep the
 * browser's own behaviour; dialogs inside the editor frames are VS27 (86c). */
function topShellModal() {
  if (document.querySelector('dialog:modal')) return null;
  return [...document.querySelectorAll('[role=dialog][aria-modal=true]')].filter(d => d.tagName !== 'DIALOG' && d.getClientRects().length).at(-1) || null;
}
function shellModalEnter(el, dir) {                       // focus a stop; an iframe at its first (dir 1) or last control
  if (el.tagName === 'IFRAME') {
    try {
      const l = frameModalTabbables(el.contentDocument.body), t = dir > 0 ? l[0] : l.at(-1);
      if (t) { el.focus(); t.focus(); return; }
    } catch { /* not ready */ }
  }
  el.focus();
}
function shellModalTab(ev) {
  if (ev.key !== 'Tab' || ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return;
  const dlg = topShellModal(); if (!dlg) return;
  const list = frameModalTabbables(dlg); if (!list.length) return;
  const a = document.activeElement, i = list.indexOf(a), back = ev.shiftKey;
  if (!dlg.contains(a)) { ev.preventDefault(); shellModalEnter(back ? list.at(-1) : list[0], back ? -1 : 1); return; }
  if (back ? i === 0 : i === list.length - 1) { ev.preventDefault(); shellModalEnter(back ? list.at(-1) : list[0], back ? -1 : 1); }
}
function toolFrameTab(ev) {                               // in a tool page: at its first / last control, step in the window
  if (ev.key !== 'Tab' || ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return;
  const w = ev.currentTarget, f = w.frameElement, dlg = f?.closest('[role=dialog][aria-modal=true]');
  if (!dlg || dlg !== topShellModal()) return;
  const doc = w.document, inner = frameModalTabbables(doc.body), a = doc.activeElement, back = ev.shiftKey;
  // VS28b: a tool page is put in after it is decompressed (OPT3); until then the frame is empty and is an edge both
  // ways (Tab there went out to the top page under load: shell-modal-tab failed once, 2026-12-15)
  if (inner.length && (back ? !(a === inner[0] || a === doc.body) : a !== inner.at(-1))) return;
  ev.preventDefault();
  const list = frameModalTabbables(dlg), i = list.indexOf(f), d = back ? -1 : 1;
  shellModalEnter(list[(i + d + list.length) % list.length] || f, d);
}
function watchShellModalFrames() {
  for (const f of document.querySelectorAll('.af2-tooldlg iframe')) {
    if (!f.__v2fShellTabLoad) { f.__v2fShellTabLoad = true; f.addEventListener('load', watchShellModalFrames); }
    try { const w = f.contentWindow; if (w && !w.__v2fShellTab) { w.__v2fShellTab = true; w.addEventListener('keydown', toolFrameTab, true); } } catch { /* not ready */ }
  }
}
window.addEventListener('keydown', shellModalTab, true);
onBodyChange(watchShellModalFrames);
window.afShellModalTab = { top: topShellModal, install: watchShellModalFrames };
