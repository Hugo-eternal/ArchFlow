/**
 * @patch SQ3
 * @title 屬性面板重建後焦點回到原欄位（改完欄位按 Tab／Enter 不再掉到頁面，之後的按鍵不會插入或刪除任務）；文字欄按 Esc 還原並把焦點交回畫布（SQ24）
 * @layer engine
 */
/* SQ3 (schedule audit 2026-12-13): a change in the properties panel commits and rebuilds the panel (inspector()), which
   removed the focused field and left the focus on <body>. The schedule takes keys on <body> as canvas keys (L3644: Tab
   appends a task and shifts the ones after it by 14 days, Enter renames) and Backspace / Delete removed the task, so
   typing a name, pressing Tab and then Backspace deleted the task. After a rebuild the focus now returns to the field
   at the same place in the panel (the one Tab moved to, or the one Enter was pressed in), if the same item is still
   selected. Leaving the panel on purpose (clicking elsewhere) is not undone: only a field removed by the rebuild is
   followed. */
const INSP_FOCUSABLE = 'input:not([type=hidden]):not([disabled]),textarea:not([disabled]),select:not([disabled]),button:not([disabled]),[tabindex]:not([tabindex="-1"])';
let inspFocus = null;   // { index, sel, el }: the panel field that last had the focus
function inspFields() {
  const box = document.getElementById('inspector');
  return box ? [...box.querySelectorAll(INSP_FOCUSABLE)].filter(e => e.offsetParent !== null) : [];
}
let inspPending = 0, inspTab = null, inspActAt = -1e9;   // inspTab: where a Tab in the panel was going ({ index, at })
/* SQ24 (user 2026-12-13: A): after adding a task the focus is in the name field with the name selected, and Esc did
   nothing, so the next A renamed the new task to 「a」 (the same in block diagrams). Esc in a text field of the panel now
   puts back the text it had when the field got the focus (nothing was committed yet: fields commit on change) and hands
   the focus back to the canvas: the selected schedule card, or the page, where the canvas keys work. */
const INSP_TEXT = 'textarea, input:not([type]), input[type=text], input[type=search]';
let inspOrig = null;   // { el, value }: the text field that has the focus and its text when it got it
function inspEscape(t) {
  if (inspOrig?.el === t && t.value !== inspOrig.value) t.value = inspOrig.value;
  inspOrig = null; inspFocus = null;
  const card = selection?.type === 'node' && document.getElementById(selection.id);
  if (card && card.tabIndex >= 0 && card.closest('#view')) card.focus({ preventScroll: true }); else t.blur();
}
function inspRestoreSoon(force = false) {
  if (!inspFocus || inspPending) return;
  inspPending = requestAnimationFrame(() => {
    inspPending = 0;
    const f = inspFocus, a = document.activeElement;
    if (!f || (!force && a && a !== document.body && a !== document.documentElement)) return;
    // only a focus lost right after a key or a click in the panel is put back; a field left later (blur() from code) stays left
    if (!force && performance.now() - inspActAt > 1000) { inspFocus = null; return; }
    if ((selection?.id ?? null) !== f.sel) { inspFocus = null; return; }
    const list = inspFields(), el = list[Math.min(f.index, list.length - 1)];
    if (!el) { inspFocus = null; return; }
    el.focus({ preventScroll: true });
    if (inspFocus) inspFocus.el = el;
  });
}
document.addEventListener('focusin', ev => {
  const t = ev.target;
  if (!t?.closest?.('#inspector')) { if (t && t !== document.body) inspFocus = null; return; }   // Tab out of the panel: stop following
  const index = inspFields().indexOf(t), tab = inspTab && performance.now() - inspTab.at < 400 ? inspTab : null;
  inspTab = null;
  if (t.matches?.(INSP_TEXT) && inspOrig?.el !== t) inspOrig = { el: t, value: t.value };
  // Tab out of a changed field: the rebuild happens while the browser moves the focus, which can land on the rebuilt
  // copy of the field just left; the field Tab was going to is the one to keep
  if (tab && index !== tab.index) { inspFocus = { index: tab.index, sel: selection?.id ?? null, el: null }; inspRestoreSoon(true); return; }
  inspFocus = index < 0 ? null : { index, sel: selection?.id ?? null, el: t };
}, true);
document.addEventListener('keydown', ev => {
  if (ev.target?.closest?.('#inspector')) inspActAt = performance.now();
  if (ev.key === 'Escape' && ev.target?.closest?.('#inspector')) {   // Esc leaves the field on purpose
    inspFocus = null;
    if (!ev.isComposing && ev.target.matches?.(INSP_TEXT)) { ev.preventDefault(); inspEscape(ev.target); }
    return;
  }
  if (ev.key !== 'Tab' || ev.ctrlKey || ev.altKey || ev.metaKey || !ev.target?.closest?.('#inspector')) return;
  const list = inspFields(), i = list.indexOf(ev.target);
  inspTab = i < 0 ? null : { index: i + (ev.shiftKey ? -1 : 1), at: performance.now() };
  if (inspTab && (inspTab.index < 0 || inspTab.index >= list.length)) inspTab = null;   // Tab out of the panel
}, true);
// a click or tap outside the panel leaves it on purpose
document.addEventListener('pointerdown', ev => { if (!ev.target?.closest?.('#inspector')) inspFocus = null; else inspActAt = performance.now(); }, true);
// the field was removed by the rebuild (or the focus dropped to the page some other way): put it back
document.addEventListener('focusout', ev => { if (inspFocus && ev.target?.closest?.('#inspector') && !ev.relatedTarget) inspRestoreSoon(); }, true);
{
  const box = document.getElementById('inspector');
  if (box) new MutationObserver(() => inspRestoreSoon()).observe(box, { childList: true, subtree: true });
}
window.afInspectorFocus = { state: () => inspFocus && { index: inspFocus.index, sel: inspFocus.sel } };
