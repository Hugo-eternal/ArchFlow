/**
 * @patch CORE
 * @title 共用小工具：語系文字 T／tr、目前是否為功能／電源設計、是否正在輸入文字；殼層內嵌編輯器的原始碼修正清單（FRAME_SRC_FIXES）
 * @layer engine
 * Shared by every later file (one scope, file order).
 */
const EN=()=>document.documentElement.lang==='en',T=(z,e)=>EN()?e:z;
const tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
// OPT7: shared XSS / CSS-injection sanitizers for untrusted project JSON fields rendered into HTML or SVG strings
const escHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const safeCssColor=(v,fb='#2B5C8A')=>{const s=String(v??'').trim();return /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|hsl)a?\(\s*[\d.\s%,/]+\s*\)|var\(--af[a-z0-9-]+\))$/i.test(s)?s:fb;};
const safeHref=v=>{const s=String(v??'').trim();return /^(?:https?:|mailto:|#)/i.test(s)?s:'';};
window.afSanitize={html:escHtml,color:safeCssColor,href:safeHref};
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
// FQ35 + OPT5: unified MutationObserver hub so ~50 patch watchers share 3 observers (body childList, body toggle attrs,
// and #inspector childList) plus one coalesced rAF queue instead of creating dozens of redundant subtree observers.
const BODY_WATCHERS = [], BODY_FRAME_WATCHERS = [], BODY_TOGGLE_WATCHERS = [], INSP_WATCHERS = [];
let bodyFrameQueued = false;
const onBodyChange = fn => { BODY_WATCHERS.push(fn); };
const onBodyFrame = fn => { BODY_FRAME_WATCHERS.push(fn); };
const onBodyToggle = fn => { BODY_TOGGLE_WATCHERS.push(fn); };
const onInspectorChange = fn => { INSP_WATCHERS.push(fn); };
new MutationObserver(recs => {
  for (const fn of BODY_WATCHERS) try { fn(recs); } catch (e) { setTimeout(() => { throw e; }); }
  if (BODY_FRAME_WATCHERS.length && !bodyFrameQueued) {
    bodyFrameQueued = true;
    requestAnimationFrame(() => {
      bodyFrameQueued = false;
      for (const fn of BODY_FRAME_WATCHERS) try { fn(); } catch (e) { setTimeout(() => { throw e; }); }
    });
  }
}).observe(document.body, { childList: true, subtree: true });
new MutationObserver(recs => {
  for (const fn of BODY_TOGGLE_WATCHERS) try { fn(recs); } catch (e) { setTimeout(() => { throw e; }); }
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-checked'] });
{ const insp = document.getElementById('inspector'); if (insp) new MutationObserver(recs => { for (const fn of INSP_WATCHERS) try { fn(recs); } catch (e) { setTimeout(() => { throw e; }); } }).observe(insp, { childList: true }); }
window.afObserverHub = { body: () => BODY_WATCHERS.length, bodyFrame: () => BODY_FRAME_WATCHERS.length, bodyToggle: () => BODY_TOGGLE_WATCHERS.length, inspector: () => INSP_WATCHERS.length };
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
