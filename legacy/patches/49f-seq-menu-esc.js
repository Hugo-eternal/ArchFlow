/**
 * @patch VS26
 * @title 上電時序工具列選單：「範本」按 Esc 會關閉；從選單項目按 Esc 時焦點回到開啟它的按鈕
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* VS26 keyboard audit (2026-12-10, every popup button in the five design types): the power-sequence editor's toolbar
 * menus (新增訊號, 顯示, 範本) are disclosure-style: their items are ordinary buttons reached with Tab after the
 * trigger. 新增訊號 and 顯示 close on Esc, 範本 did not (its component only closes on a click outside). And with the
 * focus on an item, Esc closed the menu under it, leaving the focus on the frame's <body>. The components are in the
 * shell's srcdoc source, so they are fixed as the frame is inserted (as VS23, 49e): Esc closes all three, and when the
 * focus was inside the menu it goes back to the trigger. */
frameSrcFix('af2-seq-frame', 'VS26 toolbar menu Esc returns to the trigger',
  'd=u=>{u.key==="Escape"&&o(!1)}',
  'd=u=>{u.key==="Escape"&&(n.current?.contains(document.activeElement)&&n.current.querySelector("button")?.focus(),o(!1))}');
frameSrcFix('af2-seq-frame', 'VS26 template menu closes on Esc',
  'let n=l=>{o.current?.contains(l.target)||i(!1)};return document.addEventListener("pointerdown",n,!0),()=>document.removeEventListener("pointerdown",n,!0)},[e])',
  'let n=l=>{o.current?.contains(l.target)||i(!1)},k=l=>{l.key==="Escape"&&(o.current?.contains(document.activeElement)&&o.current.querySelector("button")?.focus(),i(!1))};return document.addEventListener("pointerdown",n,!0),document.addEventListener("keydown",k),()=>{document.removeEventListener("pointerdown",n,!0),document.removeEventListener("keydown",k)}},[e])');
