/**
 * @patch UX18
 * @title 流程圖「選取步驟後直接打字命名」也能用中文輸入法：選取一個步驟時有一個看不見的輸入框接住輸入法的文字（組字時顯示在步驟上），選好字後開啟命名並帶入
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* UX18 (critique 2026-12-08 F2): the flowchart starts renaming the selected step when a key is typed (the keydown's
 * one-character key). With a Chinese input method nothing is focused but the page, so there is nowhere for the input
 * method to put its text: after Tab added a step, typing 「開啟 VDD」 named it 「VDD」.
 * Now, while exactly one step is selected (not a picture) and nothing else has the focus, a transparent input in the
 * flowchart editor holds the focus at that step. Keys that are not part of composing reach the editor's shortcuts as
 * before (Tab, Enter, arrows, Delete, Ctrl+Z, typing a letter …). Text the input method commits — or any text put there —
 * opens the editor's rename box with that text, caret at the end; while composing, the text shows on the step.
 * The editor's keyboard and paste handlers skipped every input element; they now let this one through (FRAME_SRC_FIXES).
 * window.afFlowIme.state() in the flowchart frame reports what the input holds. */
frameSrcFix('af2-flow-frame', 'UX18 keys reach the shortcuts from the input proxy',
  'if(/INPUT|TEXTAREA|SELECT/.test(g)||u.target.isContentEditable)return;let L=u.ctrlKey||u.metaKey',
  'if((/INPUT|TEXTAREA|SELECT/.test(g)||u.target.isContentEditable)&&!(u.target.dataset?.afIme&&!u.isComposing&&u.keyCode!==229))return;let L=u.ctrlKey||u.metaKey', 'UX18');   // FQ34: with the next one
frameSrcFix('af2-flow-frame', 'UX18 committed text opens the rename box',
  'B&&u.key.length===1&&!L&&!u.altKey&&u.key!==" "&&(u.preventDefault(),w({kind:"node",id:B,value:u.key}))',
  'B&&u.key.length===1&&!L&&!u.altKey&&u.key!==" "&&(u.preventDefault(),w({kind:"node",id:B,value:u.afText||u.key,fresh:!!u.afText}))', 'UX18');
frameSrcFix('af2-flow-frame', 'UX18 paste reaches the editor from the input proxy',
  'let l=u=>{if(/INPUT|TEXTAREA|SELECT/.test(u.target.tagName)||u.target.isContentEditable)return;let g=[...u.clipboardData',
  'let l=u=>{if((/INPUT|TEXTAREA|SELECT/.test(u.target.tagName)||u.target.isContentEditable)&&!u.target.dataset?.afIme)return;let g=[...u.clipboardData');

function flowImeInstall(w) {
  const d = w.document;
  if (!d?.body || d.getElementById('afImeProxy')) return;
  const css = d.createElement('style');
  css.textContent = '#afImeProxy{position:fixed;left:0;top:0;width:2px;height:24px;padding:0;margin:0;border:0;outline:0;opacity:0;background:transparent;color:transparent;caret-color:transparent;font:14px/1.4 system-ui,sans-serif;z-index:30;pointer-events:none}' +
    '#afImeProxy.is-composing{opacity:1;height:auto;padding:4px 8px;border:2px solid #2563EB;border-radius:6px;background:#fff;color:#14202C;caret-color:#14202C;box-shadow:0 2px 8px rgba(20,32,44,.16)}';
  d.head.append(css);
  const p = d.createElement('input');
  p.id = 'afImeProxy'; p.type = 'text'; p.dataset.afIme = '1'; p.autocomplete = 'off'; p.spellcheck = false; p.tabIndex = -1;
  p.setAttribute('aria-label', d.documentElement.lang === 'en' ? 'Type to rename the selected step' : '直接輸入即可改寫選取的步驟名稱');
  d.body.append(p);
  let composing = false, last = '', boxW = 96, owner = null, skip = false;
  const flow = () => w.__flow;
  const step = () => {
    const s = flow()?.sel?.(); if (!s || s.edge || s.nodes?.length !== 1) return null;
    const n = flow().doc().nodes.find(x => x.id === s.nodes[0]); return n && n.type !== 'image' ? n : null;
  };
  const place = n => {
    const g = d.querySelector(`.fl-node[data-node="${n.id}"]`); if (!g) return;
    const r = g.getBoundingClientRect();
    boxW = Math.max(96, Math.round(r.width - 16));                // while composing the box covers the step's name
    p.style.left = Math.round(r.left + 8) + 'px'; p.style.top = Math.round(r.top + r.height / 2 - 16) + 'px';
  };
  const commit = () => {
    const t = p.value; p.value = ''; p.classList.remove('is-composing'); p.style.width = '';
    if (skip) { skip = false; return; }                            // FQ24: already given to its step
    if (!t.trim() || !step()) return;
    last = t;
    const ev = new w.KeyboardEvent('keydown', { key: 'x', bubbles: true, cancelable: true });
    ev.afText = t;                                                 // read by the editor's typing branch (fix above)
    p.dispatchEvent(ev);
  };
  p.addEventListener('compositionstart', () => { composing = true; skip = false; const n = step(); owner = n?.id || null; if (n) place(n); p.classList.add('is-composing'); p.style.width = boxW + 'px'; });
  // FQ24: a press elsewhere while composing (another step, a link, the canvas) selected that and the composed text then
  // renamed the newly selected step, while the box was still drawn on the first one. The text now goes to the step it
  // was composed for, before the press changes the selection, and the composition ends there.
  w.addEventListener('pointerdown', e => {
    if (!composing || e.target === p || e.target.closest?.(`.fl-node[data-node="${owner}"]`)) return;
    const t = p.value;
    skip = true; composing = false; p.value = ''; p.classList.remove('is-composing'); p.style.width = '';
    if (t.trim() && step()?.id === owner) { last = t; const ev = new w.KeyboardEvent('keydown', { key: 'x', bubbles: true, cancelable: true }); ev.afText = t; p.dispatchEvent(ev); }
    p.blur();
  }, true);
  p.addEventListener('compositionend', () => { composing = false; w.setTimeout(commit, 0); });
  p.addEventListener('input', e => { if (composing || e.isComposing) { p.style.width = Math.max(boxW, p.value.length * 16 + 20) + 'px'; return; } commit(); });
  p.addEventListener('blur', () => { if (!composing) { p.value = ''; p.classList.remove('is-composing'); } });
  // hold the focus while one step is selected and nothing else has it; let go when that ends.
  // FQ1: only while the editor frame itself has the focus: when the person moves to the shell (project name, a menu,
  // a dialog, the command palette) the frame's own activeElement is its body, and taking the focus back from there
  // sent their typing (and Backspace) to the selected step
  // A press in the canvas counts as well: the editor cancels pointerdown there, so the click alone does not focus the
  // frame; any focus that lands outside the frame afterwards ends that claim.
  let pressed = false;
  w.addEventListener('pointerdown', () => { pressed = true; }, true);
  try { w.parent.document.addEventListener('focusin', e => { if (e.target !== w.frameElement) pressed = false; }, true); } catch { /* */ }
  const frameFocused = () => { try { return pressed || w.parent.document.activeElement === w.frameElement; } catch { return d.hasFocus(); } };
  const sync = () => {
    const n = step(), a = d.activeElement, editing = d.querySelector('.fl-edit');
    if (n && !editing && frameFocused() && (a === p || a === d.body || a === d.documentElement || !a)) {
      if (a !== p) { place(n); p.focus({ preventScroll: true }); }
    } else if (a === p && !composing) p.blur();
  };
  let q = 0; const queue = () => { if (!q) q = w.requestAnimationFrame(() => { q = 0; sync(); }); };
  new w.MutationObserver(queue).observe(d.body, { childList: true, subtree: true });
  for (const t of ['pointerup', 'keyup', 'focusout', 'focus']) w.addEventListener(t, queue, true);
  queue();
  w.afFlowIme = { state: () => ({ focused: d.activeElement === p, composing, value: p.value, last }), sync };
}
// additions that live inside the flowchart editor's page: installed on every load of the frame (later patches add theirs)
const FLOW_FRAME_INSTALLS = [flowImeInstall];
function flowFrameHook(f) {
  if (!f || f.dataset.v2fHook) return;
  f.dataset.v2fHook = '1';
  const run = () => { for (const fn of FLOW_FRAME_INSTALLS) try { fn(f.contentWindow); } catch { /* the page is not ready */ } };
  f.addEventListener('load', run);
  try { if (f.contentDocument?.readyState === 'complete' && f.contentWindow.__flow) run(); } catch { /* */ }
}
new MutationObserver(() => flowFrameHook(document.getElementById('af2-flow-frame'))).observe(document.body, { childList: true, subtree: true });
flowFrameHook(document.getElementById('af2-flow-frame'));
