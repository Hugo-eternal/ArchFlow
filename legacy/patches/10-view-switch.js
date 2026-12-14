/**
 * @patch M6
 * @title 設計檢視：功能檢視與電源檢視就地切換（面板＋Shift＋V）；「同時顯示電源與功能」開關（VB1）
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
// VB1: one switch shows the power and the function content together (no faded wires, values on the blocks) in either view; saved with the diagram, one undo step
function setViewBoth(on){if(!blockDesign())return false;on=!!on;if(!!model.afViewBoth===on)return true;if(on)model.afViewBoth=true;else delete model.afViewBoth;render();commit();
 notify(on?T('已同時顯示電源與功能：線路不淡化，方塊顯示電源數值；匯出跟著顯示。可復原。','Power and function shown together: no faded wires, power values on the blocks; export follows. Undo available.'):T('已回到單一檢視的強調方式。可復原。','Back to the emphasis of the current view. Undo available.'));return true}
// AQ6: the setting was saved with the diagram but never read back, so opening the file (or restoring the autosave) lost it
afValidatePost[afValidatePost.length]=function viewBothSaveStep(__r,raw){if(raw&&raw.afViewBoth===true&&__r&&!__r.schedule)__r.afViewBoth=true;return __r};
function viewRow(){
 const insp=document.getElementById('inspector');if(!insp)return;
 const d=typeof currentDesign==='function'?currentDesign():null,show=!!d&&['function','power'].includes(d.type)&&!selection&&!window.afFrames?.selected?.()&&!(window.afMulti?.size()>1);
 let row=document.getElementById('v2fViewRow');
 if(!show){row?.remove();return}
 const both=String(!!model.afViewBoth);if(row&&row.dataset.type===d.type&&row.dataset.both===both&&insp.firstElementChild===row)return;
 row?.remove();row=document.createElement('section');row.id='v2fViewRow';row.className='v2f-view';row.dataset.type=d.type;row.dataset.both=both;
 const title=document.createElement('div');title.className='section-title';title.textContent=T('設計檢視','Design view');
 const seg=document.createElement('div');seg.className='af15-seg';seg.setAttribute('role','group');seg.setAttribute('aria-label',T('設計檢視','Design view'));
 for(const[t,z,e]of[['function','功能檢視','Function view'],['power','電源檢視','Power view']]){const b=document.createElement('button');b.type='button';b.textContent=T(z,e);b.setAttribute('aria-pressed',String(d.type===t));b.onclick=()=>switchView(t);seg.append(b)}
 const hint=document.createElement('p');hint.className='v2f-hint';hint.textContent=T('切換不改變方塊與線路（Shift＋V）','Blocks and wires stay the same (Shift+V)');
 const sw=document.createElement('label');sw.className='v2f-both';const cb=document.createElement('input');cb.type='checkbox';cb.setAttribute('role','switch');cb.checked=!!model.afViewBoth;cb.onchange=()=>setViewBoth(cb.checked);
 const txt=document.createElement('span');txt.textContent=T('同時顯示電源與功能','Show power and function together');sw.append(cb,txt);
 row.append(title,seg,sw,hint);insp.prepend(row);
}
{const insp=document.getElementById('inspector');if(insp)new MutationObserver(viewRow).observe(insp,{childList:true});}
window.addEventListener('keydown',ev=>{const t=ev.target;if(t?.closest?.('input,textarea,select,[contenteditable="true"]'))return;if(ev.key==='V'&&ev.shiftKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){const d=typeof currentDesign==='function'?currentDesign():null;if(d&&['function','power'].includes(d.type)){ev.preventDefault();ev.stopImmediatePropagation();switchView(d.type==='power'?'function':'power')}}},true);
const css=document.createElement('style');css.textContent='.v2f-view{margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid var(--line,#E3E7EB)}#inspector .v2f-view .af15-seg{display:flex;gap:0;padding:0;border:1px solid var(--af-rule);border-radius:7px;overflow:hidden;background:var(--af-sheet)}#inspector .v2f-view .af15-seg button{height:35px!important;border-left:1px solid var(--af-rule-2)!important;border-radius:0!important;color:var(--af-text)!important;font-weight:500!important}#inspector .v2f-view .af15-seg button:first-child{border-left:0!important}#inspector .v2f-view .af15-seg button[aria-pressed=true]{background:var(--af-trace)!important;color:#fff!important;box-shadow:none}.v2f-view .af15-seg button{flex:1;justify-content:center;text-align:center}.v2f-both{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;cursor:pointer}.v2f-both input{margin:0;width:16px;height:16px;accent-color:var(--af-primary,#2B5C8A)}.v2f-hint{margin:8px 0 0;font-size:12px;color:var(--af-muted,#647080);line-height:1.5}';document.head.append(css);
window.afView={switchTo:switchView,setBoth:setViewBoth,both:()=>!!model.afViewBoth};
viewRow();
