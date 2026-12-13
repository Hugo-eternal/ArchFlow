/**
 * @patch AD3b
 * @title 狀態列左側的設計類型改為「架構圖 · 功能檢視／電源檢視」（殼層原本寫「功能方塊／電源架構」）
 * @layer shell
 * @anchor editor .af2-status .af2-status-kind
 */
// The shell writes the type name as a text node after the icon; it is replaced here and put back each
// time the shell renders it again (the observer reacts to the shell's text changes only).
// AQ32 (user 2026-12-13): English names of the views are capitalised like the panel's buttons (Function view / Power view)
const VIEW_NAMES={function:['架構圖 · 功能檢視','Architecture · Function view'],power:['架構圖 · 電源檢視','Architecture · Power view']};
const BOTH_NAME=['架構圖 · 電源＋功能','Architecture · Power + function']; // VB1
function statusKind(){const k=document.querySelector('.af2-status .af2-status-kind');if(!k)return;const names=VIEW_NAMES[k.dataset.kind]&&model.afViewBoth?BOTH_NAME:VIEW_NAMES[k.dataset.kind];if(!names)return;const want=tr(...names),tn=[...k.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim());if(tn&&tn.nodeValue!==want)tn.nodeValue=want}
new MutationObserver(statusKind).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-kind']});
statusKind();
