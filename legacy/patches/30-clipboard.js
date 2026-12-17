/**
 * @patch N2
 * @title 複製、剪下、貼上（Ctrl／Cmd＋C／X／V）：方塊、元件、文字框、區域框；Ctrl／Cmd＋D 原地複製一份（FB7，不動剪貼簿）；同名方塊加序號（FB7）
 * @layer engine
 */
/* N2: copy, cut and paste blocks, parts, text boxes and area frames (Ctrl/Cmd + C, X, V). A frame is copied with the blocks, branch points and text boxes inside it and the wires between them. Pasted items get new ids, land in free space beside the original and are selected; reference designators are renumbered when they would clash. */
let clip=null,pasteCount=0;
function frameSelected(){return !selection&&window.afFrames?.selected?.()?(model.afFrames||[]).find(f=>f.id===window.afFrames.selected())||null:null}
function copySet(){
 const ids=typeof multiIds==='function'?multiIds():[];if(ids.length>1){const set=new Set(ids);return{frame:null,nodes:clone(model.nodes.filter(n=>set.has(n.id))),junctions:[],texts:[],edges:clone(model.edges.filter(e=>set.has(e.a.node)&&set.has(e.b.node)))}}
 const frame=frameSelected();
 if(frame){const m=window.afFrames.members(frame.id),nodeIds=new Set(m.nodes.map(n=>n.id)),jIds=new Set(m.junctions.map(j=>j.id)),inSet=r=>r.node?nodeIds.has(r.node):jIds.has(r.junction);
  return{frame:clone(frame),nodes:clone(m.nodes),junctions:clone(m.junctions),texts:clone(m.texts),edges:clone(model.edges.filter(e=>inSet(e.a)&&inSet(e.b)))}}
 if(selection?.type==='node'){const n=model.nodes.find(n=>n.id===selection.id);return n?{frame:null,nodes:[clone(n)],junctions:[],texts:[],edges:[]}:null}
 if(selection?.type==='text'){const t=(model.texts||[]).find(t=>t.id===selection.id);return t?{frame:null,nodes:[],junctions:[],texts:[clone(t)],edges:[]}:null}
 return null}
function describe(s){const n=s.nodes.length,t=s.texts.length;return s.frame?tr('區域框「'+(s.frame.title||'')+'」（'+n+' 個方塊）','area frame "'+(s.frame.title||'')+'" ('+n+' block'+(n===1?'':'s')+')'):n?tr(n+' 個方塊',n+' block'+(n===1?'':'s')):tr(t+' 個文字框',t+' text box'+(t===1?'':'es'))}
function copySelection(){const s=copySet();if(!s){notify(selection?.type==='edge'||selection?.type==='junction'?tr('線路要和兩端的方塊一起複製：選取區域框可複製整個區域。','Wires are copied with their blocks: select an area frame to copy the whole area.'):tr('請先選取方塊、文字框或區域框。','Select a block, text box or area frame first.'));return false}clip=s;pasteCount=0;notify(tr('已複製 ','Copied ')+describe(s)+tr('，按 Ctrl＋V 貼上。','. Press Ctrl+V to paste.'));return true}
function cutSelection(){const s=copySet();if(!copySelection())return;multi.clear();const ids=new Set(s.nodes.map(n=>n.id)),jids=new Set(s.junctions.map(j=>j.id)),tids=new Set(s.texts.map(t=>t.id)),touches=r=>ids.has(r.node)||jids.has(r.junction);
 model.nodes=model.nodes.filter(n=>!ids.has(n.id));model.junctions=(model.junctions||[]).filter(j=>!jids.has(j.id));model.texts=(model.texts||[]).filter(t=>!tids.has(t.id));model.edges=model.edges.filter(e=>!touches(e.a)&&!touches(e.b));
 if(s.frame)model.afFrames=(model.afFrames||[]).filter(f=>f.id!==s.frame.id);
 selection=null;if(s.frame)window.afFrames.select(null);render();commit();inspector();notify(tr('已剪下 ','Cut ')+describe(s)+tr('，按 Ctrl＋V 貼上；可按復原還原。','. Press Ctrl+V to paste; undo restores it.'))}
function box(n){const s=size(n);return{x:n.x,y:n.y,w:s.w,h:s.h}}
function freeOffset(s,from=pasteCount){const g=Number(model.afGrid?.size)||10,step=g*Math.ceil(40/g),rect=r=>({x:r.x,y:r.y,w:r.w,h:r.h}),boxes=[...s.nodes.map(box),...(s.frame?[rect(s.frame)]:[])],others=[...model.nodes.map(box),...(s.frame?(model.afFrames||[]).map(rect):[])],hit=(dx,dy)=>boxes.some(a=>others.some(b=>a.x+dx<b.x+b.w+g&&b.x<a.x+dx+a.w+g&&a.y+dy<b.y+b.h+g&&b.y<a.y+dy+a.h+g));
 for(let k=from+1;k<from+80;k++){const d=k*step;if(!hit(d,d))return{dx:d,dy:d,k}}
 const right=Math.max(0,...others.map(b=>b.x+b.w)),left=Math.min(...boxes.map(b=>b.x),...s.texts.map(t=>t.x),s.frame?s.frame.x:Infinity);return{dx:Math.ceil((right+4*step-left)/g)*g,dy:0,k:from+1}}
// FB7: a pasted or duplicated block whose name is already on the diagram gets the next free number (MCU → MCU 2, MCU 3)
// CR9: a number at the end counts as such a copy number only when the name without it, or another numbered copy, is on the diagram; otherwise it belongs to the name (USB 3 → USB 3 2, not USB 2)
function nameFor(name,used){const v=String(name||'').trim();if(!v||!used.has(v))return name;const m=/^(.*\S)\s+\d+$/.exec(v),copyOf=b=>u=>u!==v&&u.startsWith(b+' ')&&/^\d+$/.test(u.slice(b.length+1)),base=m&&(used.has(m[1])||[...used].some(copyOf(m[1])))?m[1]:v;let i=2;while(used.has(base+' '+i))i++;return base+' '+i}
function refFor(ref,used){const m=/^([A-Za-z]+)(\d+)$/.exec(ref||'');if(!m||!used.has(ref))return ref;let i=Number(m[2]);while(used.has(m[1]+i))i++;return m[1]+i}
function pasteClipboard(){if(!clip)return notify(tr('剪貼簿是空的：先選取方塊、文字框或區域框，按 Ctrl＋C 複製。','Nothing to paste: select a block, text box or area frame and press Ctrl+C.'));
 pasteCount=pasteSet(clone(clip),pasteCount,[tr('已貼上 ','Pasted '),tr('；可按復原取消。','; undo removes it.')])}
// FB7: Ctrl/Cmd + D duplicates the selection beside itself without touching the clipboard (same set and placement as copy + paste)
function duplicateSelection(){const s=copySet();if(!s){notify(tr('請先選取方塊、文字框或區域框，再按 Ctrl＋D 複製一份。','Select a block, text box or area frame, then press Ctrl+D to duplicate it.'));return false}pasteSet(s,0,[tr('已複製一份 ','Duplicated '),tr('；可按復原取消。','; undo removes it.')]);return true}
// the copies get new ids, move by dx,dy and join the diagram (no render or undo step: the caller does that; FB7 Alt-drag places them at 0,0)
function placeSet(s,dx,dy){
 const nodeMap=new Map(),portMap=new Map(),jMap=new Map(),used=new Set(model.nodes.map(n=>n.ref).filter(Boolean)),names=new Set(model.nodes.map(n=>String(n.partNumber||'').trim()).filter(Boolean)),symNames=new Set(model.nodes.filter(n=>n.afSym).map(n=>n.partNumber).filter(Boolean)); // AR4: a symbol's partNumber is its value, voltage or label (10kΩ, 3.3V, CN1, R1): only a reference-like label gets the next number (CN1 → CN2, R1 → R2); values stay; the LCD module's name follows its size
 for(const n of s.nodes){const id=uid();nodeMap.set(n.id,id);n.id=id;n.x+=dx;n.y+=dy;delete n.afLocked;const pm=new Map();for(const p of n.ports||[]){const pid=uid();pm.set(p.id,pid);p.id=pid;delete p.afLocked}portMap.set(id,pm);if(n.ref){n.ref=refFor(n.ref,used);used.add(n.ref)}if(n.partNumber&&n.afSym!=='lcd'){if(n.afSym){n.partNumber=refFor(n.partNumber,symNames);symNames.add(n.partNumber)}else{n.partNumber=nameFor(n.partNumber,names);names.add(String(n.partNumber).trim())}}}
 for(const j of s.junctions){const id=uid();jMap.set(j.id,id);j.id=id;j.x+=dx;j.y+=dy}
 const end=r=>r.junction?{junction:jMap.get(r.junction)}:{node:nodeMap.get(r.node),port:portMap.get(nodeMap.get(r.node))?.get(r.port)};
 for(const e of s.edges){e.id=uid();e.a=end(e.a);e.b=end(e.b);e.manual=Array.isArray(e.manual)?e.manual.map(p=>({x:p.x+dx,y:p.y+dy})):null;for(const key of ['afRouteOnly','afLabelMark','afUnifiedLabel','afGridLocked'])delete e[key]}
 for(const t of s.texts){t.id=uid();t.x+=dx;t.y+=dy}
 if(s.frame){s.frame.id=uid();s.frame.x+=dx;s.frame.y+=dy}
 model.nodes.push(...s.nodes);model.junctions=[...(model.junctions||[]),...s.junctions];model.edges.push(...s.edges);model.texts=[...(model.texts||[]),...s.texts];if(s.frame)model.afFrames=[...(model.afFrames||[]),s.frame];
}
function pasteSet(s,from,[pre,post]){
 if(afLimitReached({nodes:s.nodes.length,edges:s.edges.length,junctions:s.junctions.length,texts:s.texts.length}))return from; // AQ3
 const {dx,dy,k}=freeOffset(s,from);placeSet(s,dx,dy);
 render();commit();
 if(s.frame)window.afFrames.select(s.frame.id);else if(s.nodes.length>1)setMulti(s.nodes.map(n=>n.id),{quiet:true});else if(s.nodes.length)select({type:'node',id:s.nodes[0].id});else if(s.texts.length)select({type:'text',id:s.texts[0].id});
 const b=s.nodes[0]?box(s.nodes[0]):s.texts[0]?{x:s.texts[0].x,y:s.texts[0].y,w:s.texts[0].w||0,h:0}:null;if(b&&typeof focusPoint==='function')focusPoint({x:b.x+b.w/2,y:b.y+b.h/2});
 notify(pre+describe(s)+post);return k}
function clipboardKeys(ev){if(!(ev.ctrlKey||ev.metaKey)||ev.altKey||ev.shiftKey||ev.defaultPrevented)return;const k=ev.key.toLowerCase();if(!['c','x','v','d'].includes(k)||editingText(ev)||!blockDesign()||document.querySelector('dialog[open]')||(typeof drag!=='undefined'&&drag))return;
 if(k==='v'){if(!clip)return;ev.preventDefault();pasteClipboard();return}
 if(k==='d'){ev.preventDefault();duplicateSelection();return} // also keeps the browser's bookmark shortcut off the canvas
 if(!copySet()&&!selection)return;ev.preventDefault();if(k==='c')copySelection();else cutSelection()}
window.addEventListener('keydown',clipboardKeys);
window.afClipboard={copy:copySelection,cut:cutSelection,paste:pasteClipboard,duplicate:duplicateSelection,has:()=>!!clip};
