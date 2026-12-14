/**
 * @patch FQ2
 * @title 流程圖：在改名框或右側欄位打字後直接按 Ctrl+S，先提交正在輸入的文字再存檔（不再跳出瀏覽器的另存網頁）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ2 (flowchart audit 2026-12-14, as PQ1 for the power sequence): Ctrl+S in the step's rename box, the panel's 文字
 * box, 寬／高 or a select did nothing in the app and was not cancelled, so a real browser offered to save the web page;
 * the editor's keyboard handler returned early for every field and the rename box stopped the key. Now Ctrl/⌘+S in the
 * rename box commits it (as Enter) and saves one task later; in any other field the key reaches the editor's save,
 * which blurs the field first (so its value is committed and React passes the document to the host), saves one task
 * later and puts the focus back. */
frameSrcFix('af2-flow-frame', 'FQ2 Ctrl+S passes the fields',
  '&&!(u.target.dataset?.afIme&&!u.isComposing&&u.keyCode!==229))return;let L=u.ctrlKey||u.metaKey',
  '&&!(u.target.dataset?.afIme&&!u.isComposing&&u.keyCode!==229)&&!((u.ctrlKey||u.metaKey)&&!u.altKey&&u.key.toLowerCase()==="s"))return;let L=u.ctrlKey||u.metaKey');
frameSrcFix('af2-flow-frame', 'FQ2 save commits the field first',
  'if(L&&y==="s"){u.preventDefault(),Bt?Bt.save():X2();return}',
  'if(L&&y==="s"){u.preventDefault();const af2A=document.activeElement,af2K=af2A&&af2A!==document.body&&!af2A.dataset?.afIme&&af2A.matches?.("input,textarea,select");if(!af2K){Bt?Bt.save():X2();return}af2A.blur();setTimeout(()=>{Bt?Bt.save():X2();af2A.isConnected&&af2A.focus({preventScroll:!0})},0);return}');
frameSrcFix('af2-flow-frame', 'FQ2 Ctrl+S in the rename box',
  'onKeyDown:l=>{if(l.stopPropagation(),l.key==="Escape")',
  'onKeyDown:l=>{if((l.ctrlKey||l.metaKey)&&!l.altKey&&l.key.toLowerCase()==="s"){l.stopPropagation(),l.preventDefault(),Ar(!0),setTimeout(()=>Bt?Bt.save():X2(),0);return}if(l.stopPropagation(),l.key==="Escape")');
