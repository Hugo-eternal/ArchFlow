/**
 * @patch N9b
 * @title 多選方塊一起拖曳與方向鍵移動（AU4：單一選取的方塊也可用方向鍵移動）；Alt＋拖曳複製方塊（FB7）；拖曳被中斷時還原（CR10）
 * @layer engine
 */
/* N9b: move the selected blocks together: drag one of them, or use the arrow keys (one grid cell; Shift: five). Wires between them keep their manual paths (shifted); wires to other blocks are re-routed. A move that would overlap another block is undone. */
let groupDrag=null;
function gridStep(){return Number(model.afGrid?.size)||10}
function moveCheck(ids,dx,dy){const set=new Set(ids),g=gridStep(),boxOf=n=>{const s=size(n);return{x:n.x,y:n.y,w:s.w,h:s.h}},moved=model.nodes.filter(n=>set.has(n.id)).map(n=>{const b=boxOf(n);return{...b,x:b.x+dx,y:b.y+dy}}),others=model.nodes.filter(n=>!set.has(n.id)).map(boxOf);return !moved.some(a=>others.some(b=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h))}
function applyMove(ids,base,dx,dy){const set=new Set(ids);for(const n of model.nodes)if(set.has(n.id)){const o=base.nodes.get(n.id);n.x=o.x+dx;n.y=o.y+dy;const el=document.getElementById(n.id);if(el){el.style.left=n.x+'px';el.style.top=n.y+'px'}}
 for(const e of model.edges){const inA=set.has(e.a.node),inB=set.has(e.b.node);if(!inA&&!inB)continue;const m=base.manual.get(e.id);if(inA&&inB)e.manual=m?m.map(p=>({x:p.x+dx,y:p.y+dy})):null;else e.manual=null;delete e.afRouteOnly;delete e.afLabelMark}}
function moveBase(ids){const set=new Set(ids);return{nodes:new Map(model.nodes.filter(n=>set.has(n.id)).map(n=>[n.id,{x:n.x,y:n.y}])),manual:new Map(model.edges.map(e=>[e.id,e.manual?clone(e.manual):null]))}}
function lockedIn(ids){const set=new Set(ids);return model.nodes.some(n=>set.has(n.id)&&n.afLocked)}
function startGroupDrag(ev,block,ids=multiIds(),extra){if(lockedIn(ids)){notify(tr('選取的方塊中有已鎖定的方塊，無法一起移動。','A selected block is locked, so the group cannot move.'));return}groupDrag={ids,block:block.id,start:point(ev),base:moveBase(ids),before:clone(model),dx:0,dy:0,moved:false,pointer:ev.pointerId,...extra};view.setPointerCapture(ev.pointerId)}
/* FB7: Alt (Option) + drag a block makes a copy and drags the copy; the original stays. With several blocks selected, the whole selection is copied (with the wires between them). Copy and move are one undo step; a click without moving, or a drop on another block, leaves the diagram as it was. */
function altDuplicateDrag(ev,block){const ids=multi.size>1&&multi.has(block.id)?multiIds():[block.id],set=new Set(ids),before=clone(model),
 s={frame:null,nodes:clone(model.nodes.filter(n=>set.has(n.id))),junctions:[],texts:[],edges:clone(model.edges.filter(e=>set.has(e.a.node)&&set.has(e.b.node)))},grab=ids.indexOf(block.id);
 if(afLimitReached({nodes:s.nodes.length,edges:s.edges.length}))return; // AQ3
 placeSet(s,0,0);render();const copies=s.nodes.map(n=>n.id);if(copies.length>1)setMulti(copies,{quiet:true});
 startGroupDrag(ev,{id:copies[grab]},copies,{before,dup:true})}
function moveGroupDrag(ev){const d=groupDrag,p=point(ev),g=gridStep(),dx=Math.round((p.x-d.start.x)/g)*g,dy=Math.round((p.y-d.start.y)/g)*g;if(dx===d.dx&&dy===d.dy)return;d.dx=dx;d.dy=dy;d.moved=d.moved||dx!==0||dy!==0;applyMove(d.ids,d.base,dx,dy);drawEdges()}
/* LQ7 (parts library audit): an Alt-drag copy dropped over a block (most often its own original: a short drag of a large
   block such as the LCD module) was undone, so the LCD module seemed not to copy at all. The copy now goes to the free spot
   nearest the drop: the smallest whole-grid offset at which no copied block overlaps another (one grid cell apart);
   null when there is none within the group's own size. */
function dupFreeOffset(ids){const set=new Set(ids),g=gridStep(),gap=g,boxOf=n=>{const s=size(n);return{x:n.x,y:n.y,w:s.w,h:s.h}},moved=model.nodes.filter(n=>set.has(n.id)).map(boxOf),others=model.nodes.filter(n=>!set.has(n.id)).map(boxOf);if(!moved.length)return null;
 const W=Math.max(...moved.map(b=>b.x+b.w))-Math.min(...moved.map(b=>b.x)),H=Math.max(...moved.map(b=>b.y+b.h))-Math.min(...moved.map(b=>b.y)),R=Math.ceil((Math.max(W,H)+2*gap)/g)+1;
 const free=(ox,oy)=>!moved.some(a=>others.some(b=>a.x+ox<b.x+b.w+gap&&b.x<a.x+ox+a.w+gap&&a.y+oy<b.y+b.h+gap&&b.y<a.y+oy+a.h+gap));
 for(let r=1;r<=R;r++){const ring=[];for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(Math.max(Math.abs(i),Math.abs(j))===r)ring.push([i*g,j*g]);ring.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));for(const[ox,oy]of ring)if(free(ox,oy))return[ox,oy]}
 return null}
function endGroupDrag(ev){const d=groupDrag;groupDrag=null;try{view.releasePointerCapture(d.pointer)}catch(e){}
 if(d.dup&&!d.moved){model=d.before;render();paintMulti();notify(tr('按住 Alt 拖曳方塊可複製一份。','Hold Alt and drag a block to copy it.'));return}
 if(!d.moved){clearMulti();select({type:'node',id:d.block});return}
 let shifted=false;if(!moveCheck(d.ids,0,0)&&d.dup){const o=dupFreeOffset(d.ids);if(o){applyMove(d.ids,d.base,d.dx+o[0],d.dy+o[1]);drawEdges();shifted=true}} // LQ7
 if(!moveCheck(d.ids,0,0)){model=d.before;render();paintMulti();notify(tr('不能疊在其他方塊上，已放回原位。','Blocks cannot overlap other blocks; the move was undone.'));return}
 render();commit();if(d.dup){if(d.ids.length>1)setMulti(d.ids,{quiet:true});else{clearMulti();select({type:'node',id:d.block})}notify(tr('已複製 ','Copied ')+tr(d.ids.length+' 個方塊',d.ids.length+' block'+(d.ids.length>1?'s':''))+(shifted?tr('，放在最近的空位','; placed in the nearest free spot'):'')+tr('；可按復原取消。','; undo removes the copy.'))}paintMulti();inspector()}
/* AU4: the arrow keys also move a single selected block (the keyboard path from the contents list) */
function nudgeIds(){if(!blockDesign())return[];/* SQ12: blocks only; a schedule card moves with its own keys (L683) */if(multi.size>=2)return multiIds();return selection?.type==='node'&&model.nodes.some(n=>n.id===selection.id)?[selection.id]:[]}
function nudgeGroup(dx,dy){const ids=nudgeIds();if(!ids.length)return false;if(lockedIn(ids)){notify(ids.length>1?tr('選取的方塊中有已鎖定的方塊，無法一起移動。','A selected block is locked, so the group cannot move.'):tr('這個方塊已鎖定，無法移動。','This block is locked and cannot move.'));return true}if(!moveCheck(ids,dx,dy)){notify(tr('前方有其他方塊，無法移動。','Another block is in the way.'));return true}applyMove(ids,moveBase(ids),dx,dy);render();commit();paintMulti();if(ids.length===1&&typeof announce==='function'){const n=model.nodes.find(n=>n.id===ids[0]);announce(tr('已移動到 X '+n.x+'，Y '+n.y,'Moved to X '+n.x+', Y '+n.y))}return true}
window.addEventListener('pointermove',ev=>{if(groupDrag){ev.stopImmediatePropagation();moveGroupDrag(ev)}},true);
window.addEventListener('pointerup',ev=>{if(groupDrag){ev.stopImmediatePropagation();endGroupDrag(ev)}},true);
/* CR10: a drag the system interrupts (pointercancel, or the view losing the pointer capture) puts everything back: an Alt-drag copy does not stay on top of the original, and the blocks no longer follow the mouse until the next click */
function cancelGroupDrag(){const d=groupDrag;if(!d)return;groupDrag=null;try{view.releasePointerCapture(d.pointer)}catch(e){}if(!d.moved&&!d.dup)return;model=d.before;render();paintMulti();notify(d.dup?tr('拖曳中斷，沒有複製。','The drag was interrupted; nothing was copied.'):tr('拖曳中斷，方塊已放回原位。','The drag was interrupted; the blocks are back in place.'))}
window.addEventListener('pointercancel',ev=>{if(groupDrag&&ev.pointerId===groupDrag.pointer)cancelGroupDrag()},true);
view.addEventListener('lostpointercapture',ev=>{if(groupDrag&&ev.pointerId===groupDrag.pointer)cancelGroupDrag()});
/* SQ12: in a schedule, a task picked with the mouse leaves the focus on the page; the arrow keys go to its card in the timeline (the nudge the card's tooltip promises) instead of an invisible block move with an undo step of its own */
function schedNudge(ev){if(typeof isSchedule!=='function'||!isSchedule()||selection?.type!=='node'||multi.size>=2||editingText(ev)||widgetKeys(ev)||document.querySelector('dialog[open]')||ev.ctrlKey||ev.metaKey||ev.altKey)return;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key))return;if((window.afScheduleView?.()||'timeline')!=='timeline')return;const t=ev.target;if(!(t===document.body||t?.closest?.('#view')))return;const el=document.getElementById(selection.id);if(!el||typeof el.onkeydown!=='function'||t===el)return;el.onkeydown(ev);ev.stopImmediatePropagation()}
window.addEventListener('keydown',ev=>{if(!blockDesign()){schedNudge(ev);return}if(!nudgeIds().length||editingText(ev)||widgetKeys(ev)||document.querySelector('dialog[open]')||ev.ctrlKey||ev.metaKey||ev.altKey)return;const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];if(!k)return;const s=gridStep()*(ev.shiftKey?5:1);if(nudgeGroup(k[0]*s,k[1]*s)){ev.preventDefault();ev.stopImmediatePropagation()}},true);
