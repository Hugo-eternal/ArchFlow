/**
 * @patch FQ39
 * @title 流程圖：「流程檢查」按鈕報告展開狀態（aria-expanded），在問題清單按 Esc 焦點回到按鈕；縮放百分比按鈕說出目前縮放與動作；縮放按鈕有清楚的焦點框
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ39 (flowchart audit 2026-12-14):
 * - 「n 個問題」 opens a list (a dialog) but reported aria-pressed, as a toggle; it now reports aria-expanded and
 *   aria-haspopup="dialog" (the editor's toolbar button takes `expanded` beside `pressed`).
 * - Esc in that list closed it and left the focus on the page body; it now goes back to the button.
 * - The 「80%」 button was named 80% (its tooltip said 回到 100%): it is named 「縮放 80%，按一下回到 100%」.
 * - The four zoom buttons showed the browser's thin 1 px focus ring on the canvas; they get the app's 2 px ink ring. */
frameSrcFix('af2-flow-frame', 'FQ39 toolbar buttons can report expanded',
  'function er({icon:t,label:a,onClick:r,disabled:e,badge:i,pressed:o,kind:n}){return(0,c.jsxs)("button",{type:"button",className:`fl-btn${n?" "+n:""}`,onClick:r,disabled:e,"aria-pressed":o,',
  'function er({icon:t,label:a,onClick:r,disabled:e,badge:i,pressed:o,kind:n,expanded:af2x}){return(0,c.jsxs)("button",{type:"button",className:`fl-btn${n?" "+n:""}`,onClick:r,disabled:e,"aria-pressed":o,"aria-expanded":af2x,"aria-haspopup":af2x===void 0?void 0:"dialog",');
frameSrcFix('af2-flow-frame', 'FQ39 the flow check button reports its list',
  'onClick:()=>W(C==="check"?null:"check"),pressed:C==="check"}', 'onClick:()=>W(C==="check"?null:"check"),expanded:C==="check"}');
frameSrcFix('af2-flow-frame', 'FQ39 Esc in the issue list returns to its button',
  'if(u.key==="Escape"&&C&&g!=="TEXTAREA"){W(null);return}',
  'if(u.key==="Escape"&&C&&g!=="TEXTAREA"){W(null),u.target.closest?.(".fl-issues")&&setTimeout(()=>document.querySelector(".fl-menu-wrap>.fl-btn[aria-expanded]")?.focus(),0);return}');
frameSrcFix('af2-flow-frame', 'FQ39 the zoom percentage says what it does',
  U('className:"fl-zoom-pct",title:r("回到 100%","Reset to 100%"),'),
  U('className:"fl-zoom-pct",title:r("回到 100%","Reset to 100%"),"aria-label":r(`縮放 ${Math.round(G*100)}%，按一下回到 100%`,`Zoom ${Math.round(G*100)}%; click to reset to 100%`),'));
FLOW_FRAME_INSTALLS.push(w => {
  const d = w.document;
  if (!d?.head || d.getElementById('v2fFlowZoomFocus')) return;
  const css = d.createElement('style'); css.id = 'v2fFlowZoomFocus';
  css.textContent = '.fl-zoom button:focus-visible{outline:2px solid #1E4A73;outline-offset:2px}';
  d.head.append(css);
});
