/**
 * @patch CORE
 * @title 共用小工具：語系文字 T／tr、目前是否為功能／電源設計、是否正在輸入文字
 * @layer engine
 * Shared by every later file (one scope, file order).
 */
const EN=()=>document.documentElement.lang==='en',T=(z,e)=>EN()?e:z;
const tr=(zh,en)=>document.documentElement.lang==='en'?en:zh;
function blockDesign(){const d=typeof currentDesign==='function'?currentDesign():null;return !!d&&['function','power'].includes(d.type)&&!(typeof isSchedule==='function'&&isSchedule())}
function editingText(ev){const t=ev.target;return !!t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))||!!String(window.getSelection?.()||'').trim()}
