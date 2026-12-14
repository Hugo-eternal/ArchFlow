/**
 * @patch PQ12
 * @title 上電時序：焦點在按鈕、分段鈕、選單或對話框時，Enter／方向鍵／Delete 交給該元素，不再改到選取的列
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ12 (power-sequence audit 2026-12-14): the editor's single keys acted on the selected row wherever the focus was.
 * With a row selected, Enter on 「新增電源軌」 (or a row's 下移, or 新增訊號) started renaming the row instead of pressing
 * the button, and → on the 上電／斷電／合併 segmented control changed the row's delay (1 → 2 ms) instead of moving the
 * choice. As AQ8's widgetKeys for the app, a key whose target is a button, link, radio, tab, menu item, option, splitter
 * or anything inside a menu, list, tab row, radio group or dialog now belongs to that element: Enter, the arrows,
 * Delete and Backspace are left to it. F2, Escape and the Ctrl shortcuts are unchanged. The editor's radio groups
 * (上電／斷電／合併 and the others) had no arrow keys of their own: an arrow on a radio now picks the next or previous
 * one and moves the focus there (ARIA radio group). */
frameSrcFix('af2-seq-frame', 'PQ12 widget flag',
  '[contenteditable=true]"),Z=H.ctrlKey||H.metaKey;',
  '[contenteditable=true]"),Z=H.ctrlKey||H.metaKey,af2W=!O&&!!H.target.closest?.("button,a[href],summary,[role=radio],[role=tab],[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio],[role=option],[role=separator],[role=slider],[role=menu],[role=menubar],[role=listbox],[role=tablist],[role=radiogroup],[role=dialog]");if(af2W&&!Z&&/^Arrow/.test(H.key)&&H.target.matches?.("[role=radio]")){const af2G=[...H.target.closest("[role=radiogroup]")?.querySelectorAll("[role=radio]:not(:disabled)")||[]],af2I=af2G.indexOf(H.target);if(af2I>=0){H.preventDefault();const af2N=af2G[(af2I+(H.key==="ArrowLeft"||H.key==="ArrowUp"?-1:1)+af2G.length)%af2G.length];af2N.click(),af2N.focus();return}}');
frameSrcFix('af2-seq-frame', 'PQ12 Delete belongs to a widget',
  '!O&&l&&(H.key==="Delete"||H.key==="Backspace")', '!O&&!af2W&&l&&(H.key==="Delete"||H.key==="Backspace")');
frameSrcFix('af2-seq-frame', 'PQ12 left and right belong to a widget',
  '!O&&l&&(H.key==="ArrowLeft"||H.key==="ArrowRight")', '!O&&!af2W&&l&&(H.key==="ArrowLeft"||H.key==="ArrowRight")');
frameSrcFix('af2-seq-frame', 'PQ12 up and down belong to a widget',
  '!O&&l&&(H.key==="ArrowUp"||H.key==="ArrowDown")', '!O&&!af2W&&l&&(H.key==="ArrowUp"||H.key==="ArrowDown")');
frameSrcFix('af2-seq-frame', 'PQ12 Enter belongs to a widget',
  '!O&&l&&(H.key==="Enter"||H.key==="F2")', '!O&&l&&(H.key==="Enter"&&!af2W||H.key==="F2")');
