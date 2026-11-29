/**
 * @patch N2b
 * @title 工具列「復原、重做」旁的剪下、複製、貼上按鈕
 * @layer shell
 * @anchor editor .af2-cmdbar .af2-group[data-group="history"]
 */
/* N2b: cut, copy and paste buttons next to undo / redo in the shell toolbar (the shell has no source, so they are added to its "history" group and put back if it re-renders) */
const CLIP_ICONS={cut:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>',copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',paste:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>'};
function clipButtons(){const g=document.querySelector('.af2-cmdbar .af2-group[data-group="history"]');if(!g)return;if(!g.querySelector('[data-cmd="v2fCut"]')){for(const [k,zh,en,key,run] of [['cut','剪下','Cut','X',cutSelection],['copy','複製','Copy','C',copySelection],['paste','貼上','Paste','V',pasteClipboard]]){const b=document.createElement('button');b.type='button';b.className='af2-tool is-icon is-shortcut v2f-clip';b.dataset.cmd='v2f'+k[0].toUpperCase()+k.slice(1);b.setAttribute('aria-label',tr(zh,en));b.dataset.tip=tr(zh+'（Ctrl + '+key+'）',en+' (Ctrl + '+key+')');b.innerHTML='<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" height="1em" width="1em">'+CLIP_ICONS[k]+'</svg>';b.addEventListener('click',ev=>{ev.preventDefault();run();syncClipButtons()});g.append(b)}}syncClipButtons()}
function syncClipButtons(){const on=blockDesign(),has=!!copySet();for(const b of document.querySelectorAll('.v2f-clip')){b.hidden=!on;b.disabled=b.dataset.cmd==='v2fPaste'?!clip:!has}}
new MutationObserver(()=>{if(!document.querySelector('[data-cmd="v2fCut"]'))clipButtons()}).observe(document.body,{childList:true,subtree:true});
for(const t of ['pointerup','keyup'])document.addEventListener(t,()=>requestAnimationFrame(syncClipButtons),true);
if(typeof afSettle==='function')afSettle(1000,syncClipButtons);
clipButtons();
