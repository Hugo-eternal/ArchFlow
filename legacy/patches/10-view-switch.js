/**
 * @patch M6
 * @title 設計檢視：功能檢視與電源檢視就地切換（面板＋Shift＋V）
 * @layer engine
 */
// M6: switch the open design between the function view and the power view, in place, as one undo step
function switchView(to){
 const d=typeof currentDesign==='function'?currentDesign():null;if(!d||!['function','power'].includes(d.type)||!['function','power'].includes(to))return false;
 if(d.type===to)return true;
 const from=d.type;
 try{if(past.length){const top=JSON.parse(past.at(-1));if(top.afViewType!=='function'&&top.afViewType!=='power'){top.afViewType=from;past[past.length-1]=JSON.stringify(top)}}}catch(e){}
 model.afViewType=to;d.type=to;if(typeof designSelect!=='undefined'&&designSelect)designSelect.dataset.signature='';
 selection=null;render();commit();try{syncProjectChrome()}catch(e){}
 notify(to==='power'?T('已切換為電源檢視：同一張圖，可標註電壓、電流、功率與效率；可復原。','Switched to the power view: same diagram, with voltage, current, power and efficiency fields. Undo available.'):T('已切換為功能檢視：同一張圖，電源數值保留。可復原。','Switched to the function view: same diagram, power values kept. Undo available.'));
 return true;
}
function viewRow(){
 const insp=document.getElementById('inspector');if(!insp)return;
 const d=typeof currentDesign==='function'?currentDesign():null,show=!!d&&['function','power'].includes(d.type)&&!selection&&!window.afFrames?.selected?.()&&!(window.afMulti?.size()>1);
 let row=document.getElementById('v2fViewRow');
 if(!show){row?.remove();return}
 if(row&&row.dataset.type===d.type&&insp.firstElementChild===row)return;
 row?.remove();row=document.createElement('section');row.id='v2fViewRow';row.className='v2f-view';row.dataset.type=d.type;
 const title=document.createElement('div');title.className='section-title';title.textContent=T('設計檢視','Design view');
 const seg=document.createElement('div');seg.className='af15-seg';seg.setAttribute('role','group');seg.setAttribute('aria-label',T('設計檢視','Design view'));
 for(const[t,z,e]of[['function','功能檢視','Function view'],['power','電源檢視','Power view']]){const b=document.createElement('button');b.type='button';b.textContent=T(z,e);b.setAttribute('aria-pressed',String(d.type===t));b.onclick=()=>switchView(t);seg.append(b)}
 const hint=document.createElement('p');hint.className='v2f-hint';hint.textContent=T('同一張圖的兩種看法：切換不會改變方塊、接腳與線路（Shift＋V）。','Two views of the same diagram: switching keeps blocks, pins and wires (Shift+V).');
 row.append(title,seg,hint);insp.prepend(row);
}
{const insp=document.getElementById('inspector');if(insp)new MutationObserver(viewRow).observe(insp,{childList:true});}
window.addEventListener('keydown',ev=>{const t=ev.target;if(t?.closest?.('input,textarea,select,[contenteditable="true"]'))return;if(ev.key==='V'&&ev.shiftKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){const d=typeof currentDesign==='function'?currentDesign():null;if(d&&['function','power'].includes(d.type)){ev.preventDefault();ev.stopImmediatePropagation();switchView(d.type==='power'?'function':'power')}}},true);
const css=document.createElement('style');css.textContent='.v2f-view{margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid var(--line,#E3E7EB)}.v2f-view .af15-seg{display:flex}.v2f-view .af15-seg button{flex:1;justify-content:center;text-align:center}.v2f-hint{margin:8px 0 0;font-size:11.5px;color:var(--af-muted,#647080);line-height:1.5}';document.head.append(css);
window.afView={switchTo:switchView};
viewRow();
