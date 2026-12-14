/**
 * @patch FQ38
 * @title 流程圖工具列的 Tab 順序與畫面順序一致：整理版面、插入圖片、分欄、復原、重做、流程檢查
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ38 (flowchart audit 2026-12-14): CR4 showed undo and redo after the main toolbar buttons with CSS order, but they
 * stayed first in the page: Tab reached 復原 and 重做 before 整理版面 while the eye saw them after 分欄, so the focus
 * jumped back and forth along the toolbar.
 * The editor now builds the toolbar in the shown order (the separator, 復原 and 重做 come after 分欄, before 流程檢查),
 * so CR4 needs no order rules. The two fixes are one group (FQ34): taking the buttons out without putting them back
 * would lose undo. */
const FLOW_BAR_UNDO = U('(0,c.jsx)(er,{icon:Lg,label:r("復原","Undo"),onClick:Z2,disabled:!s.current.past.length}),(0,c.jsx)(er,{icon:yg,label:r("重做","Redo"),onClick:_o,disabled:!s.current.future.length}),');
frameSrcFix('af2-flow-frame', 'FQ38 undo and redo leave the start of the toolbar',
  'className:"fl-bar",children:[' + FLOW_BAR_UNDO + '(0,c.jsx)("span",{className:"fl-sep"}),', 'className:"fl-bar",children:[', 'FQ38');
frameSrcFix('af2-flow-frame', 'FQ38 undo and redo come after the main actions',
  'onClick:vc}),(0,c.jsxs)("div",{className:"fl-menu-wrap"',
  'onClick:vc}),(0,c.jsx)("span",{className:"fl-sep"}),' + FLOW_BAR_UNDO + '(0,c.jsxs)("div",{className:"fl-menu-wrap"', 'FQ38');
