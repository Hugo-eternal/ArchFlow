/**
 * @patch N3
 * @title 自動暫存到瀏覽器與下次開啟時恢復
 * @layer engine
 */
/* N3: autosave and recovery. While a project has unsaved changes it is stored in this browser every 2 s (and when the page is hidden or closed); saving the JSON or opening another file removes the copy. On the next start a dialog offers to restore it through the normal open-file path. */
const SAVE_KEY='archflow-v2-autosave';let lastSig=null,lastTop=null,tooBig=false;
function readAutosave(){try{const r=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return r&&r.project&&Array.isArray(r.project.designs)?r:null}catch(e){return null}}
function autosaveNow(force){if(typeof projectMeta==='undefined'||!projectMeta.started||(typeof drag!=='undefined'&&drag)||document.getElementById('v2fRecover')?.open)return;
 if(!projectMeta.dirty){try{localStorage.removeItem(SAVE_KEY)}catch(e){}lastSig=null;lastTop=null;return}
 const top=past.at(-1),sig=[past.length,future.length,activeDesignId,projectMeta.name,designs.map(d=>d.id+':'+d.name+':'+(d.state?.view||'')+':'+JSON.stringify(d.state?.gantt||'')).join('|')/* GT1: switching the schedule view is a change too */].join('/');if(sig===lastSig&&top===lastTop)return;
 /* N3 fix: projectData() blurs the focused element (to commit a field being edited). Never do that while the user types: skip this tick; any other focused element gets its focus back. */const act=document.activeElement,typing=!!act&&act!==document.body&&(act.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(act.tagName));if(typing&&force!==true)return;
 try{const text=JSON.stringify({savedAt:Date.now(),name:projectMeta.name,project:projectData()});if(act&&act!==document.body&&!typing&&act.isConnected&&document.activeElement!==act)act.focus({preventScroll:true});if(text.length>4500000){if(!tooBig){tooBig=true;notify(tr('專案太大，無法在瀏覽器自動暫存；請記得儲存 JSON。','The project is too large to autosave in the browser; remember to save the JSON.'))}return}localStorage.setItem(SAVE_KEY,text);lastSig=sig;lastTop=top}catch(e){}}
setInterval(autosaveNow,2000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')autosaveNow(true)});
window.addEventListener('pagehide',()=>autosaveNow(true));
async function restoreAutosave(rec){const input=document.getElementById('file');if(!input||typeof input.onchange!=='function')return false;const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(rec.project)],'autosave.json',{type:'application/json'}));input.files=dt.files;await input.onchange({target:input});if(!projectMeta.started)return false;
 if(rec.name)projectMeta.name=rec.name;projectMeta.dirty=true;if(typeof syncProjectChrome==='function')syncProjectChrome();lastSig=null;autosaveNow();notify(tr('已恢復上次未儲存的專案；請記得儲存 JSON。','Restored the unsaved project; remember to save the JSON.'));return true}
function offerAutosave(){const rec=readAutosave();if(!rec||(typeof projectMeta!=='undefined'&&projectMeta.started))return false;
 let d=document.getElementById('v2fRecover');if(!d){d=document.createElement('dialog');d.id='v2fRecover';document.body.append(d)}
 const when=new Date(rec.savedAt).toLocaleString(document.documentElement.lang==='en'?'en':'zh-TW',{dateStyle:'medium',timeStyle:'short'}),n=rec.project.designs.length;
 d.innerHTML='<div class="dialog-head"><strong></strong><button type="button" data-act="close">✕</button></div><div class="dialog-body"><p class="export-note"></p><div class="v2f-recover-actions"><button type="button" data-act="drop"></button><button type="button" class="primary export-action" data-act="ok"></button></div></div>';
 d.querySelector('strong').textContent=tr('恢復未儲存的專案？','Restore the unsaved project?');d.querySelector('[data-act=close]').setAttribute('aria-label',tr('關閉','Close'));
 d.querySelector('p').textContent=tr('「'+(rec.name||'未命名專案')+'」（'+n+' 張設計）在 '+when+' 自動暫存後沒有儲存 JSON。恢復後請記得儲存。','"'+(rec.name||'Untitled project')+'" ('+n+' design'+(n===1?'':'s')+') was autosaved at '+when+' but not saved as JSON. Save it after restoring.');
 d.querySelector('[data-act=drop]').textContent=tr('捨棄','Discard');d.querySelector('[data-act=ok]').textContent=tr('恢復','Restore');
 d.onclick=async ev=>{const a=ev.target.closest?.('[data-act]')?.dataset.act;if(!a)return;d.close();if(a==='drop'){try{localStorage.removeItem(SAVE_KEY)}catch(e){}}else if(a==='ok')await restoreAutosave(rec)};
 d.showModal();return true}
setTimeout(offerAutosave,800);
window.afAutosave={key:SAVE_KEY,read:readAutosave,save:autosaveNow,offer:offerAutosave,restore:restoreAutosave};
