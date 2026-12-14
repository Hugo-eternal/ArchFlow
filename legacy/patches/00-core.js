/**
 * @patch CORE
 * @title 共用小工具：語系文字 T／tr、目前是否為功能／電源設計、是否正在輸入文字；殼層內嵌編輯器的原始碼修正清單（FRAME_SRC_FIXES）
 * @layer engine
 * Shared by every later file (one scope, file order).
 */
const EN=()=>document.documentElement.lang==='en',T=(z,e)=>EN()?e:z;
const tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
function blockDesign(){const d=typeof currentDesign==='function'?currentDesign():null;return !!d&&['function','power'].includes(d.type)&&!(typeof isSchedule==='function'&&isSchedule())}
// AQ8: a key that lands in a menu, list, tab row, radio group or dialog belongs to that widget (arrow keys move its focus), not to the canvas; an open menu counts even when focus stayed on its trigger
function widgetKeys(ev){const t=ev.target;return !!t?.closest?.('[role=menu],[role=menubar],[role=listbox],[role=tablist],[role=radiogroup],[role=tree],[role=grid],[role=slider],[role=dialog]')||[...document.querySelectorAll('[role=menu],[role=listbox]')].some(m=>m.getClientRects().length>0)}
function editingText(ev){const t=ev.target;return !!t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))||!!String(window.getSelection?.()||'').trim()}
// Fixes to the source of the shell's srcdoc editors (flowchart, power sequence). The shell builds those pages from a
// string we have no source for; a later patch registers { frame, id, find, replace } here and 39c-frame-clipboard.js
// applies them when the frame is inserted, before its first document runs. Each find must occur exactly once; a fix
// whose text is not there is skipped and listed by window.afFrameClipboard.fixes() (the E2E test checks it), so a
// changed shell is noticed instead of silently half-patched.
// FQ34: fixes that only work together (one opens a bracket the next closes, one declares a name the next uses) share a
// group: the group is applied at its first member, all members in order, only when every one finds its text once;
// otherwise none is applied and each reads 'missing' or 'ambiguous', or 'group' when it was found but a partner was not.
const FRAME_SRC_FIXES = [];
// FQ35: one observer of the page body for the patches that wait for the shell's editor frames (39c, 53, 86c; each had
// its own), its watchers called in file order as their observers were; an error in one still reaches the page
const BODY_WATCHERS = [];
const onBodyChange = fn => { BODY_WATCHERS.push(fn); };
new MutationObserver(() => { for (const fn of BODY_WATCHERS) try { fn(); } catch (e) { setTimeout(() => { throw e; }); } }).observe(document.body, { childList: true, subtree: true });
function frameSrcFix(frame, id, find, replace, group) { FRAME_SRC_FIXES.push({ frame, id, find, replace, group, state: 'pending' }); }
// PQ36: the editors' sources write every non-ASCII character as a \uXXXX escape; U(text) writes a find or replace text
// the same way (it was copied into 47, 47b, 48, 49h and the PQ patches)
const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
function applyFrameSrcFix(f, src) {
  const i = src.indexOf(f.find);
  if (i < 0 || src.indexOf(f.find, i + 1) >= 0) return { state: i < 0 ? 'missing' : 'ambiguous', src };
  return { state: 'applied', src: src.slice(0, i) + (typeof f.replace === 'function' ? f.replace(f.find) : f.replace) + src.slice(i + f.find.length) };
}
function applyFrameSrcFixes(frameId, src, list = FRAME_SRC_FIXES) {
  const done = new Set();
  for (const f of list) {
    if (f.frame !== frameId || done.has(f)) continue;
    const members = f.group ? list.filter(g => g.frame === frameId && g.group === f.group) : [f];
    let out = src; const states = members.map(g => { const r = applyFrameSrcFix(g, out); out = r.src; return r.state; });
    const ok = states.every(s => s === 'applied');
    members.forEach((g, k) => { done.add(g); g.state = ok || states[k] !== 'applied' ? states[k] : 'group'; });
    if (ok) src = out;
  }
  return src;
}
