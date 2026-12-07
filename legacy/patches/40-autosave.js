/**
 * @patch N3
 * @title 自動暫存到瀏覽器與下次開啟時恢復；每個分頁各存一份、不互刪，儲存空間滿時提示（R1）
 * @layer engine
 */
/* N3: autosave and recovery. While a project has unsaved changes it is stored in this browser every 2 s (and when the page is hidden or closed); saving the JSON or opening another file removes the copy. On the next start a dialog offers to restore it through the normal open-file path. */
/* R1: every tab keeps its own copy (archflow-v2-autosave:<tab>; the tab id lives in sessionStorage, so a reload finds its copy again). Before, all tabs shared one key and a tab without changes removed the copy of a tab with changes every 2 s. Tabs say they are open with a heartbeat; on start the dialog offers this tab's copy, or else the newest copy of a tab that is gone. A failed write (storage full) is reported once and this tab's old copy is removed, so an outdated version is never offered back. */
const LEGACY_KEY='archflow-v2-autosave',SAVE_PREFIX=LEGACY_KEY+':',ALIVE_PREFIX='archflow-v2-alive:';
const TAB=(()=>{try{let t=sessionStorage.getItem('archflow-v2-tab');if(!t){t=Date.now().toString(36)+Math.random().toString(36).slice(2,8);sessionStorage.setItem('archflow-v2-tab',t)}return t}catch(e){return 'tab'+Math.random().toString(36).slice(2,8)}})();
const SAVE_KEY=SAVE_PREFIX+TAB;let lastSig=null,lastTop=null,tooBig=false,saveFailed=false;
function parseAutosave(key){try{const r=JSON.parse(localStorage.getItem(key)||'null');return r&&r.project&&Array.isArray(r.project.designs)?{...r,key}:null}catch(e){return null}}
function readAutosave(){return parseAutosave(SAVE_KEY)}
function tabAlive(tab){try{return tab!==TAB&&Date.now()-Number(localStorage.getItem(ALIVE_PREFIX+tab)||0)<7000}catch(e){return false}}
/** The copy to offer on start: this tab's own (a reload), else the newest copy whose tab is closed. */
function pickAutosave(){const own=readAutosave();if(own)return own;let keys=[];try{keys=Object.keys(localStorage)}catch(e){return null}
 return keys.filter(k=>k===LEGACY_KEY||(k.startsWith(SAVE_PREFIX)&&!tabAlive(k.slice(SAVE_PREFIX.length)))).map(parseAutosave).filter(Boolean).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0))[0]||null}
function dropAutosave(key=SAVE_KEY){try{localStorage.removeItem(key)}catch(e){}}
function heartbeat(){try{localStorage.setItem(ALIVE_PREFIX+TAB,String(Date.now()))}catch(e){}}
function autosaveNow(force){if(typeof projectMeta==='undefined'||!projectMeta.started||(typeof drag!=='undefined'&&drag)||document.getElementById('v2fRecover')?.open)return;
 if(!projectMeta.dirty){dropAutosave();lastSig=null;lastTop=null;return}
 const top=past.at(-1),sig=[past.length,future.length,activeDesignId,projectMeta.name,designs.map(d=>d.id+':'+d.name).join('|')].join('/');if(sig===lastSig&&top===lastTop)return;
 /* N3 fix: projectData() blurs the focused element (to commit a field being edited). Never do that while the user types: skip this tick; any other focused element gets its focus back. */const act=document.activeElement,typing=!!act&&act!==document.body&&(act.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(act.tagName));if(typing&&force!==true)return;
 try{const text=JSON.stringify({savedAt:Date.now(),name:projectMeta.name,project:projectData()});if(act&&act!==document.body&&!typing&&act.isConnected&&document.activeElement!==act)act.focus({preventScroll:true});if(text.length>4500000){if(!tooBig){tooBig=true;notify(tr('專案太大，無法在瀏覽器自動暫存；請記得儲存 JSON。','The project is too large to autosave in the browser; remember to save the JSON.'))}return}localStorage.setItem(SAVE_KEY,text);lastSig=sig;lastTop=top;saveFailed=false}
 catch(e){dropAutosave();if(!saveFailed){saveFailed=true;notify(tr('瀏覽器儲存空間已滿，無法自動暫存；請儲存 JSON，以免關閉後遺失。','Browser storage is full, so the project cannot be autosaved; save the JSON so nothing is lost when the page closes.'))}}}
setInterval(()=>{heartbeat();autosaveNow()},2000);heartbeat();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')autosaveNow(true)});
window.addEventListener('pagehide',()=>{autosaveNow(true);try{localStorage.removeItem(ALIVE_PREFIX+TAB)}catch(e){}});
async function restoreAutosave(rec){const input=document.getElementById('file');if(!input||typeof input.onchange!=='function')return false;const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(rec.project)],'autosave.json',{type:'application/json'}));input.files=dt.files;await input.onchange({target:input});if(!projectMeta.started)return false;
 if(rec.key&&rec.key!==SAVE_KEY)dropAutosave(rec.key);/* R1: the copy moves to this tab */if(rec.name)projectMeta.name=rec.name;projectMeta.dirty=true;if(typeof syncProjectChrome==='function')syncProjectChrome();lastSig=null;autosaveNow();notify(tr('已恢復上次未儲存的專案；請記得儲存 JSON。','Restored the unsaved project; remember to save the JSON.'));return true}
function offerAutosave(){const rec=pickAutosave();if(!rec||(typeof projectMeta!=='undefined'&&projectMeta.started))return false;
 let d=document.getElementById('v2fRecover');if(!d){d=document.createElement('dialog');d.id='v2fRecover';document.body.append(d)}
 const when=new Date(rec.savedAt).toLocaleString(document.documentElement.lang==='en'?'en':'zh-TW',{dateStyle:'medium',timeStyle:'short'}),n=rec.project.designs.length;
 d.innerHTML='<div class="dialog-head"><strong></strong><button type="button" data-act="close">✕</button></div><div class="dialog-body"><p class="export-note"></p><div class="v2f-recover-actions"><button type="button" data-act="drop"></button><button type="button" class="primary export-action" data-act="ok"></button></div></div>';
 d.querySelector('strong').textContent=tr('恢復未儲存的專案？','Restore the unsaved project?');d.querySelector('[data-act=close]').setAttribute('aria-label',tr('關閉','Close'));
 d.querySelector('p').textContent=tr('「'+(rec.name||'未命名專案')+'」（'+n+' 張設計）在 '+when+' 自動暫存後沒有儲存 JSON。恢復後請記得儲存。','"'+(rec.name||'Untitled project')+'" ('+n+' design'+(n===1?'':'s')+') was autosaved at '+when+' but not saved as JSON. Save it after restoring.');
 d.querySelector('[data-act=drop]').textContent=tr('捨棄','Discard');d.querySelector('[data-act=ok]').textContent=tr('恢復','Restore');
 d.onclick=async ev=>{const a=ev.target.closest?.('[data-act]')?.dataset.act;if(!a)return;d.close();if(a==='drop'){dropAutosave(rec.key)}else if(a==='ok')await restoreAutosave(rec)};
 d.showModal();return true}
setTimeout(offerAutosave,800);
window.afAutosave={key:SAVE_KEY,tab:TAB,pick:pickAutosave,read:readAutosave,save:autosaveNow,offer:offerAutosave,restore:restoreAutosave};
