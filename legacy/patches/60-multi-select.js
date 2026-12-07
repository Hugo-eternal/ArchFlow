/**
 * @patch N9a
 * @title 多選方塊：Shift／Ctrl 點選、Shift 拖曳框選、Ctrl＋A 全選（FB7）、一起刪除、複製與加區域框（FB7）
 * @layer engine
 */
/* N9a: select several blocks. Shift/Ctrl + click adds or removes a block; Shift + drag on empty canvas draws a selection box. The blocks are outlined; Delete removes them, Ctrl/Cmd + C, X, V copy them with the wires between them, Esc or a plain click clears the selection. The single `selection` stays null while several blocks are chosen. */
const multi=new Set();
function multiIds(){for(const id of [...multi])if(!model.nodes.some(n=>n.id===id))multi.delete(id);return [...multi]}
function paintMulti(){const ids=new Set(blockDesign()?multiIds():[]);for(const el of document.querySelectorAll('#blocks .block'))el.classList.toggle('v2f-multi',ids.has(el.id));dropMultiHint()}
// U10: the multi-select hint in the status bar goes away once fewer than two blocks are selected (it stayed after Esc or a new selection)
let multiHint='';function dropMultiHint(){const n=document.getElementById('notice');if(multi.size<2&&multiHint&&n&&n.textContent===multiHint){n.textContent='';multiHint=''}}
function setMulti(ids,{quiet=false}={}){multi.clear();for(const id of ids)multi.add(id);if(multi.size===1){const id=[...multi][0];multi.clear();paintMulti();select({type:'node',id});return}if(multi.size>1){if(selection||window.afFrames?.selected?.()){selection=null;window.afFrames?.select?.(null)}if(typeof refreshSelection==='function')refreshSelection();inspector();if(!quiet){multiHint=tr('已選取 '+multi.size+' 個方塊：Shift／Ctrl 點選可加減，Esc 取消。',multi.size+' blocks selected: Shift/Ctrl-click to add or remove, Esc to clear.');notify(multiHint)}}else inspector();paintMulti();syncClipButtons()}
function clearMulti(){if(!multi.size)return;multi.clear();paintMulti();inspector();syncClipButtons()}
function deleteMulti(){const ids=new Set(multiIds());if(ids.size<2)return false;model.nodes=model.nodes.filter(n=>!ids.has(n.id));model.edges=model.edges.filter(e=>!ids.has(e.a.node)&&!ids.has(e.b.node));multi.clear();selection=null;render();commit();inspector();notify(tr('已刪除 '+ids.size+' 個方塊與相連的線路；可按復原還原。','Deleted '+ids.size+' blocks and their wires; undo restores them.'));return true}
function multiRow(){const insp=document.getElementById('inspector');if(!insp)return;const ids=blockDesign()?multiIds():[];let row=document.getElementById('v2fMulti');if(ids.length<2||selection){row?.remove();return}
 const sig=ids.join(',');if(row&&row.dataset.sig===sig&&insp.firstElementChild===row)return;row?.remove();row=document.createElement('section');row.id='v2fMulti';row.className='v2f-view v2f-multi-row';row.dataset.sig=sig;
 const t=document.createElement('div');t.className='section-title';t.textContent=tr('選取的方塊（'+ids.length+'）','Selected blocks ('+ids.length+')'); // S1: the shell title above already says how many
 const names=document.createElement('p');names.className='v2f-hint';names.textContent=ids.map(id=>{const n=model.nodes.find(n=>n.id===id);return (n.partNumber||n.title||n.ref||'').trim()||tr('未命名','unnamed')}).join('、');
 const acts=document.createElement('div');acts.className='v2f-multi-acts';for(const[zh,en,run]of[['複製','Copy',copySelection],['加區域框','Frame',()=>window.afFrames?.startDraw?.()],['刪除','Delete',deleteMulti],['取消選取','Clear',clearMulti]]){const b=document.createElement('button');b.type='button';b.textContent=tr(zh,en);b.onclick=()=>run();acts.append(b)}
 row.append(t,names,acts);alignRow(row);insp.prepend(row)}
{const insp=document.getElementById('inspector');if(insp)new MutationObserver(multiRow).observe(insp,{childList:true})}
if(typeof afSettle==='function')afSettle(1050,multiRow);
afRenderLayers[afRenderLayers.length]=function multiSelectLayer(next,...a){const r=next(...a);paintMulti();return r};
let marquee=null;
function onMultiPointer(ev){if(ev.button!==0||!blockDesign()||(typeof mode!=='undefined'&&mode==='port'))return;const mod=ev.shiftKey||ev.ctrlKey||ev.metaKey,block=ev.target.closest?.('#blocks .block');
 if(block&&mod&&!ev.altKey&&!ev.target.closest('[data-port],.resize,.af-resize,input,textarea,[contenteditable="true"]')){ev.preventDefault();ev.stopImmediatePropagation();const ids=multi.size?multiIds():(selection?.type==='node'?[selection.id]:[]);const i=ids.indexOf(block.id);if(i>=0)ids.splice(i,1);else ids.push(block.id);setMulti(ids);return}
 const empty=ev.target===view||ev.target.id==='world';
 if(empty&&ev.shiftKey){ev.preventDefault();ev.stopImmediatePropagation();const box=document.createElement('div');box.className='v2f-marquee';document.body.append(box);marquee={x:ev.clientX,y:ev.clientY,box,add:multi.size?multiIds():(selection?.type==='node'?[selection.id]:[]),pointer:ev.pointerId};view.setPointerCapture(ev.pointerId);drawMarquee(ev);return}
 if(block&&ev.altKey&&!mod&&!ev.target.closest('[data-port],.resize,.af-resize,input,textarea,[contenteditable="true"]')){ev.preventDefault();ev.stopImmediatePropagation();altDuplicateDrag(ev,block);return} // FB7 (61-multi-move)
 if(block&&!mod&&multi.has(block.id)&&multi.size>1&&!ev.altKey&&!ev.target.closest('[data-port],.resize,.af-resize,input,textarea,[contenteditable="true"]')){ev.preventDefault();ev.stopImmediatePropagation();startGroupDrag(ev,block);return}
 if(multi.size&&!mod&&(empty||block))clearMulti()}
function drawMarquee(ev){const m=marquee,x=Math.min(m.x,ev.clientX),y=Math.min(m.y,ev.clientY);Object.assign(m.box.style,{left:x+'px',top:y+'px',width:Math.abs(ev.clientX-m.x)+'px',height:Math.abs(ev.clientY-m.y)+'px'})}
function endMarquee(ev){const m=marquee;marquee=null;m.box.remove();try{view.releasePointerCapture(m.pointer)}catch(e){}const x0=Math.min(m.x,ev.clientX),x1=Math.max(m.x,ev.clientX),y0=Math.min(m.y,ev.clientY),y1=Math.max(m.y,ev.clientY);if(x1-x0<4&&y1-y0<4)return;
 const hit=[...document.querySelectorAll('#blocks .block')].filter(el=>{const r=el.getBoundingClientRect(),cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2;return cx>=x0&&cx<=x1&&cy>=y0&&cy<=y1&&model.nodes.some(n=>n.id===el.id)}).map(el=>el.id);
 setMulti([...new Set([...m.add,...hit])])}
window.addEventListener('pointerdown',onMultiPointer,true); // before the engine's own capture handlers on #view
window.addEventListener('pointermove',ev=>{if(marquee){ev.stopImmediatePropagation();drawMarquee(ev)}},true);
window.addEventListener('pointerup',ev=>{if(marquee){ev.stopImmediatePropagation();endMarquee(ev)}},true);
window.addEventListener('keydown',ev=>{if(!multi.size||editingText(ev)||document.querySelector('dialog[open]'))return;if(ev.key==='Escape'){clearMulti();return}if((ev.key==='Delete'||ev.key==='Backspace')&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){if(deleteMulti()){ev.preventDefault();ev.stopImmediatePropagation()}}},true);
{const css=document.createElement('style');css.textContent='#blocks .block.v2f-multi{outline:2px solid #2B5C8A;outline-offset:3px;box-shadow:0 0 0 6px rgba(43,92,138,.12)}.v2f-marquee{position:fixed;z-index:50;border:1px solid #2B5C8A;background:rgba(43,92,138,.08);pointer-events:none}.v2f-multi-acts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}#inspector .v2f-multi-acts button{width:auto!important;margin:0!important;white-space:nowrap}';document.head.append(css)}
// FB7: Ctrl/Cmd + A selects every block of the diagram (the browser used to highlight the whole page); not while typing or with a dialog open
function selectAllBlocks(){if(!blockDesign())return false;const ids=model.nodes.map(n=>n.id);if(!ids.length){notify(tr('圖上還沒有方塊。','There are no blocks yet.'));return true}setMulti(ids,{quiet:true});if(ids.length>1){multiHint=tr('已選取全部 '+ids.length+' 個方塊：可一起移動、複製、刪除，Esc 取消。','All '+ids.length+' blocks selected: move, copy or delete them together; Esc clears.');notify(multiHint)}return true}
window.addEventListener('keydown',function selectAllKeys(ev){if(!(ev.ctrlKey||ev.metaKey)||ev.altKey||ev.shiftKey||ev.key.toLowerCase()!=='a'||editingText(ev)||document.querySelector('dialog[open]')||!blockDesign())return;const a=document.activeElement;if(a&&a!==document.body&&a.closest?.('aside,nav,[role=listbox],[role=list],[role=menu]')&&!a.closest('#view'))return;ev.preventDefault();ev.stopImmediatePropagation();selectAllBlocks()},true);
window.afMulti={ids:multiIds,set:setMulti,clear:clearMulti,size:()=>multiIds().length,all:selectAllBlocks};
