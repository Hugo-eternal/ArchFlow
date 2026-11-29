/**
 * @patch AD4
 * @title 新增方塊後直接進入名稱輸入（面板的「名稱 / 型號」欄位選取文字，可直接打字）；用 A 快捷鍵連續新增時不搶焦點
 * @layer engine
 */
let lastKeyAt=0;
window.addEventListener('keydown',ev=>{if(!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&ev.key.length===1)lastKeyAt=Date.now()},true);
function nameField(){const labels=[...document.querySelectorAll('#inspector label')];const l=labels.find(x=>/^(名稱 \/ 型號|名稱|Name)/.test(x.textContent.trim()));return l?.querySelector('input[type=text],input:not([type])')||null}
window.afFocusNewName=id=>{if(Date.now()-lastKeyAt<500)return; // added with a key (A): keep typing shortcuts working
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(selection?.type!=='node'||selection.id!==id)return;const i=nameField();if(!i)return;i.focus({preventScroll:false});i.select()}))};
