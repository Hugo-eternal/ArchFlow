/**
 * @patch FQ8
 * @title 流程圖：焦點在按鈕、色票、分段鈕或對話框時，Tab／Enter／空白鍵／方向鍵／Delete／打字交給該元素，不再新增、改名、移動或刪除選取的步驟
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ8 (flowchart audit 2026-12-14, as PQ12): the editor's keys acted on the selected step wherever the focus was. With a
 * step selected and the focus on 放大, Tab added a step (17 → 18) instead of moving on; Enter on 快捷鍵 opened the step's
 * rename box instead of the help; the arrows moved the step and Delete deleted it; a letter started renaming it. Only
 * Escape (or a click) got out of the canvas, so the toolbar could not be used from the keyboard. As PQ12, a key whose
 * target is a button, link, radio, tab, menu item, option or anything in a menu, list, radio group or dialog now
 * belongs to that element; Escape, F2 and the Ctrl shortcuts are unchanged. The radios (色票、線型、粗細) had no arrow
 * keys of their own: an arrow on a radio now picks the next or previous one and moves the focus there. */
frameSrcFix('af2-flow-frame', 'FQ8 keys on a widget belong to it',
  'let L=u.ctrlKey||u.metaKey,y=u.key.toLowerCase();',
  'let L=u.ctrlKey||u.metaKey,y=u.key.toLowerCase();if(!L&&!u.altKey&&u.key!=="Escape"&&u.key!=="F2"&&u.target.closest?.("button,a[href],summary,dialog,[role=radio],[role=tab],[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio],[role=option],[role=menu],[role=listbox],[role=tablist],[role=radiogroup],[role=dialog]")){if(/^Arrow/.test(u.key)&&u.target.matches?.("[role=radio]")){const af2G=[...u.target.closest("[role=radiogroup]")?.querySelectorAll("[role=radio]:not(:disabled)")||[]],af2I=af2G.indexOf(u.target);if(af2I>=0){u.preventDefault();const af2N=af2G[(af2I+(u.key==="ArrowLeft"||u.key==="ArrowUp"?-1:1)+af2G.length)%af2G.length];af2N.click(),af2N.focus()}}return}');
