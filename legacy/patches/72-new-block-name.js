/**
 * @patch AD4
 * @title 新增方塊後直接進入名稱輸入（面板的「名稱 / 型號」欄位選取文字，可直接打字；元件庫的符號、連接器、LCD 模組同樣進入名稱／標示／電壓欄（LQ10）；名稱尚未修改時按 Delete 刪除此方塊，Esc 回畫布）；用 A 快捷鍵連續新增時不搶焦點（含 LB2）
 * @layer engine
 */
// LB2 (user 2026-12-15): AD4 focuses and selects the new block's name field right after inserting a block (from the
// toolbar or parts library), so pressing Delete immediately wiped the text instead of deleting the block. While that
// auto-focused field has not been edited or repositioned, plain Delete deletes the newly added block (one undo step);
// typing, moving the caret, clicking inside the field, or pressing Backspace / Esc leaves text-editing behaviour intact
// (Esc already returns focus to the canvas via SQ24 in 64b-inspector-focus.js).
let lastKeyAt=0;
let newNameAuto=null; // { el, id, initial } while the AD4-focused name field is untouched
function clearNewNameAuto(ev){if(newNameAuto&&(!ev||ev.target===newNameAuto.el))newNameAuto=null}
window.addEventListener('keydown',ev=>{
 if(!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&ev.key.length===1)lastKeyAt=Date.now();
 if(!newNameAuto||ev.target!==newNameAuto.el)return;
 if((ev.key==='Delete'||ev.key==='Del')&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&!ev.shiftKey&&!ev.isComposing&&!ev.defaultPrevented&&!document.querySelector('dialog[open]')){
  const el=newNameAuto.el;
  const untouched=selection?.type==='node'&&selection.id===newNameAuto.id&&el.value===newNameAuto.initial&&el.selectionStart===0&&el.selectionEnd===el.value.length;
  newNameAuto=null;
  if(untouched){ev.preventDefault();ev.stopImmediatePropagation();removeSelection()}
  return;
 }
 if(!['Shift','Control','Alt','Meta'].includes(ev.key))newNameAuto=null;
},true);
document.addEventListener('input',clearNewNameAuto,true);
document.addEventListener('compositionstart',clearNewNameAuto,true);
document.addEventListener('pointerdown',clearNewNameAuto,true);
document.addEventListener('focusout',clearNewNameAuto,true);
// LQ10 (parts library audit): symbols and the LCD module kept the focus on the canvas while blocks and connectors went
// to their name field: a symbol's name field is renamed (標示／電壓, marked data-af-live by symbolPanel) and the LCD module
// hides the block's own fields behind its .af50-name. The first visible one of these is the name field; a GND symbol
// has none (its name is hidden), so it keeps the canvas.
function nameField(){const shown=i=>i&&!i.closest('[hidden]')&&i.getClientRects().length>0;
 for(const sel of['#inspector .af50-name input','#inspector input[data-af-live="partNumber"]']){const i=document.querySelector(sel);if(shown(i))return i}
 const labels=[...document.querySelectorAll('#inspector label')].filter(x=>!x.closest('[hidden]'));const l=labels.find(x=>/^(名稱 \/ 型號|名稱|Name)/.test(x.textContent.trim()));return l?.querySelector('input[type=text],input:not([type])')||null}
window.afFocusNewName=id=>{newNameAuto=null;if(Date.now()-lastKeyAt<500)return; // added with a key (A): keep typing shortcuts working
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(selection?.type!=='node'||selection.id!==id)return;const i=nameField();if(!i)return;i.focus({preventScroll:false});i.select();if(document.activeElement===i)newNameAuto={el:i,id,initial:i.value}}))};
