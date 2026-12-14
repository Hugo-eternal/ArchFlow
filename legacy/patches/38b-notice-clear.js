/**
 * @patch CQ5
 * @title 狀態列訊息只說明上一個動作：下一次在畫面上操作（點按、按鍵）時清除，之後的動作再寫自己的訊息
 * @layer engine
 */
/* CQ5: #notice (shown in the status bar) kept the last message until another one replaced it, so after deleting a block
 * it still read 「已切換為電源檢視…」. The message now belongs to the action that wrote it: the next pointer press or key
 * press anywhere outside the status bar clears it first (a message younger than 600 ms stays, so a press that is part of
 * the same action does not wipe it), and the action that follows writes its own message as before. Typing in a field
 * does not clear it. A message written earlier in the same event (the observer has not seen it yet) is kept. */
let noticeAt=0,noticeSeen='';
{const n=document.getElementById('notice');if(n){noticeSeen=n.textContent;noticeAt=noticeSeen.trim()?performance.now():0;new MutationObserver(()=>{if(n.textContent!==noticeSeen){noticeSeen=n.textContent;noticeAt=performance.now()}}).observe(n,{childList:true,characterData:true,subtree:true})}}
function clearStaleNotice(ev){const n=document.getElementById('notice');if(!n||!n.textContent.trim()||n.textContent!==noticeSeen||performance.now()-noticeAt<600)return; // not yet seen by the observer = written by this same event
 if(ev?.target?.closest?.('.af2-status,#notice'))return;n.textContent='';noticeSeen=''}
window.addEventListener('pointerdown',clearStaleNotice,true);
window.addEventListener('keydown',ev=>{const t=ev.target;if(t?.closest?.('input,textarea,select,[contenteditable=true]')||['Shift','Control','Alt','Meta','Tab'].includes(ev.key))return;clearStaleNotice(ev)},true);
window.afNotice={clearStale:clearStaleNotice,age:()=>performance.now()-noticeAt};
