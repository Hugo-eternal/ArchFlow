/**
 * @patch S3
 * @title 右鍵選單加入剪下、複製、貼上（方塊、文字框、多選的方塊、空白畫布）
 * @layer shell
 * @anchor menu [role=menu].af2-ctx
 * @anchor menu [role=menu].af2-ctx .af2-menu-item .af2-menu-label
 */
// The shell builds the context menu when it opens; the items are added to it then, with the shell's own
// classes, before the delete group. Right-clicking a block outside a multi-selection clears it; inside one,
// the menu works on all selected blocks and the multi-selection is restored when the menu closes.
let ctxTarget=null,ctxShown=false,lastRight=null; // ctxShown: the menu for ctxTarget has been seen open (IS5 fix, see watchContextMenus)
const CTX_ICONS={cut:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>',copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',paste:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',del:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'};
window.addEventListener('pointerdown',ev=>{if(ev.button!==2||!blockDesign()){lastRight=null;return}const b=ev.target.closest?.('#blocks .block');lastRight=b?{id:b.id,t:performance.now()}:null},true);
function onContextMenu(ev){if(!blockDesign())return;let block=ev.target.closest?.('#blocks .block');const text=ev.target.closest?.('.free-text');
 if(!block&&!text&&(ev.target===view||ev.target.id==='world')&&lastRight&&performance.now()-lastRight.t<400)block=document.getElementById(lastRight.id);
 lastRight=null;
 ctxShown=false;ctxTarget=block?{kind:'block',id:block.id}:text?{kind:'text',id:text.dataset.textId}:(ev.target===view||ev.target.id==='world')?{kind:'canvas'}:null;
 if(ctxTarget?.kind==='block'&&multi.size>1){if(!multi.has(ctxTarget.id))clearMulti();else ctxTarget.multi=multiIds()}else if(multi.size&&ctxTarget)clearMulti()}
// The shell closes its menu on Esc, and Esc also clears the selection: run the action first, then close,
// then put back the selection (and multi-selection) the action left.
function closeShellMenu(){const sel=selection?{...selection}:null,many=multiIds();document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));requestAnimationFrame(()=>{if(many.length>1)setMulti(many,{quiet:true});else if(sel&&(sel.type!=='node'||model.nodes.some(n=>n.id===sel.id))&&(sel.type!=='text'||(model.texts||[]).some(t=>t.id===sel.id)))select(sel)})}
function menuItem(icon,label,hint,run,danger){const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.className='af2-menu-item v2f-ctx-item'+(danger?' is-danger':'');b.tabIndex=-1;
 b.innerHTML='<span class="af2-menu-icon" aria-hidden="true"><svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1em" width="1em">'+CTX_ICONS[icon]+'</svg></span><span class="af2-menu-label"></span>'+(hint?'<span class="af2-menu-hint"></span>':'');
 b.querySelector('.af2-menu-label').textContent=label;if(hint)b.querySelector('.af2-menu-hint').textContent=hint;
 b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();const t=ctxTarget;ctxTarget=null;run(t);closeShellMenu()});return b}
function fillContextMenu(menu){if(menu.dataset.v2fClip||!ctxTarget||!blockDesign())return;menu.dataset.v2fClip='1';const t=ctxTarget,k=navigator.platform?.startsWith('Mac')?'⌘':'Ctrl+',items=[];
 const restore=()=>{if(t.multi?.length>1){setMulti(t.multi,{quiet:true})}};
 if(t.kind==='block'&&t.multi){const n=t.multi.length;items.push(menuItem('cut',tr('剪下 '+n+' 個方塊','Cut '+n+' blocks'),k+'X',()=>{restore();cutSelection()}),menuItem('copy',tr('複製 '+n+' 個方塊','Copy '+n+' blocks'),k+'C',()=>{restore();copySelection()}))}
 else if(t.kind==='block'||t.kind==='text')items.push(menuItem('cut',tr('剪下','Cut'),k+'X',()=>cutSelection()),menuItem('copy',tr('複製','Copy'),k+'C',()=>copySelection()));
 if(clip)items.push(menuItem('paste',tr('貼上','Paste'),k+'V',()=>{restore();pasteClipboard()}));
 if(t.kind==='block'&&t.multi)items.push(menuItem('del',tr('刪除 '+t.multi.length+' 個方塊','Delete '+t.multi.length+' blocks'),'Del',()=>{restore();deleteMulti()},true));
 /* AQ18 (user 2026-12-13: A): with several blocks selected the shell's items (編輯名稱, 新增接腳, 依連線排列接腳, its delete) act on
    the one block clicked, and after one the selection was left half-changed (Delete then removed one block): they are hidden,
    and the title says how many blocks the remaining items act on */
 if(t.kind==='block'&&t.multi){for(const it of menu.querySelectorAll('.af2-menu-item:not(.v2f-ctx-item)'))it.classList.add('v2f-ctx-hidden');
  const head=menu.firstElementChild,label=tr(t.multi.length+' 個方塊',t.multi.length+' blocks');if(head&&!head.matches('[role=menuitem],[role=separator]'))head.textContent=label;menu.setAttribute('aria-label',label);
  // the shell focuses its first item when the menu opens: keep the focus on a visible item, or Esc would land outside the menu and clear the selection
  const visible=()=>[...menu.querySelectorAll('[role=menuitem]')].find(i=>!i.classList.contains('v2f-ctx-hidden')),refocus=()=>{const a=document.activeElement;if(!a||a===document.body||a.classList?.contains('v2f-ctx-hidden'))visible()?.focus({preventScroll:true})};
  menu.addEventListener('focusin',ev=>{if(ev.target.classList?.contains('v2f-ctx-hidden'))visible()?.focus({preventScroll:true})});queueMicrotask(refocus);requestAnimationFrame(refocus)}
 if(!items.length)return;const sep=document.createElement('div');sep.className='af2-menu-sep v2f-ctx-item';sep.setAttribute('role','separator');
 const before=menu.querySelector('.af2-menu-sep');if(before)before.before(sep,...items);else menu.append(sep,...items);
 for(const x of menu.querySelectorAll('.af2-menu-sep:not(.v2f-ctx-item)')){let n=x.nextElementSibling;while(n&&n.classList.contains('v2f-ctx-hidden'))n=n.nextElementSibling;if(!n||n.classList.contains('af2-menu-sep'))x.classList.add('v2f-ctx-hidden')}
 fitMenuInView(menu);requestAnimationFrame(()=>fitMenuInView(menu))}
/* AQ16: the shell places its menu for its own items; with the added ones it grew past the bottom of a 768-high window
   (bottom 843: 複製, 刪除 out of reach). It is moved up to fit, and scrolls if it is taller than the window. */
function fitMenuInView(menu){if(!menu.isConnected)return;const pad=8,max=innerHeight-2*pad;menu.style.maxHeight=max+'px';menu.style.overflowY='auto';
 // offset sizes: the shell's opening animation scales the menu, which the bounding box would include
 const h=menu.offsetHeight,w=menu.offsetWidth;if(menu.offsetTop+h>innerHeight-pad)menu.style.top=Math.max(pad,innerHeight-pad-h)+'px';
 if(menu.offsetLeft+w>innerWidth-pad)menu.style.left=Math.max(pad,innerWidth-pad-w)+'px'}
/* 2026-12-09: a right-click also changes the selection, and that DOM change could come before the shell drew its menu; this
   took the menu for closed, dropped ctxTarget, and the menu opened without 剪下／複製. It is closed only once it was seen open. */
function watchContextMenus(){const m=document.querySelector('[role=menu].af2-ctx');if(m){ctxShown=true;fillContextMenu(m)}else if(ctxTarget&&ctxShown){ctxShown=false;const t=ctxTarget;ctxTarget=null;const act=document.activeElement,typing=!!act&&(act.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(act.tagName));if(t.multi&&!typing&&t.multi.every(id=>model.nodes.some(n=>n.id===id))&&selection?.type==='node'&&t.multi.includes(selection.id))setMulti(t.multi,{quiet:true})}}
// Keyboard: the shell moves only through its own items, so with added items the arrows are handled here.
function menuKeys(ev){const m=document.querySelector('[role=menu].af2-ctx');if(!m||!m.querySelector('.v2f-ctx-item'))return;const list=[...m.querySelectorAll('[role=menuitem]')].filter(i=>!i.classList.contains('v2f-ctx-hidden')&&!i.disabled),i=list.indexOf(document.activeElement);
 if(['ArrowDown','ArrowUp','Home','End'].includes(ev.key)){ev.preventDefault();ev.stopImmediatePropagation();const n=ev.key==='Home'?0:ev.key==='End'?list.length-1:ev.key==='ArrowDown'?(i+1)%list.length:(i<=0?list.length-1:i-1);list[n]?.focus();return}
 if((ev.key==='Enter'||ev.key===' ')&&document.activeElement?.classList.contains('v2f-ctx-item')){ev.preventDefault();ev.stopImmediatePropagation();document.activeElement.click()}}
window.addEventListener('keydown',menuKeys,true);
window.addEventListener('contextmenu',onContextMenu,true);
onBodyChange(watchContextMenus);
{const css=document.createElement('style');css.textContent='[role=menu] .v2f-ctx-hidden{display:none!important}';document.head.append(css)}
window.afContextMenu={fill:fillContextMenu,fit:fitMenuInView};
