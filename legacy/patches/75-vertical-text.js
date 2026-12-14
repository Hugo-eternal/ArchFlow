/**
 * @patch E1
 * @title 方塊文字方向「橫／直」：直書時名稱與副標題轉 90°，可畫出細長的 Source IC／TDDI
 * @layer engine
 */
// n.afTextDir==='v' (saved by validateDiagram, L359). A named render layer puts .v2f-vtext on the block; CSS turns
// the name and subtitle sideways (vertical-rl, sideways: every character rotated, as in a rotated label).
// The export (svgTextFromElement, L389) writes each column as one text rotated 90°.
function verticalTextLayer(next,...a){const r=next(...a);if(blockDesign())for(const n of model.nodes){const el=document.getElementById(n.id);if(!el?.classList.contains('block'))continue;const v=n.afTextDir==='v';el.classList.toggle('v2f-vtext',v);
 /* AQ40: the values band stays along the bottom (as a flex item it was pushed out of the block); the text columns centre above it */
 const band=v&&el.querySelector(':scope > .block-metrics');el.style.paddingBottom=band&&band.offsetHeight?band.offsetHeight+'px':''}return r}
/** AQ40: how long the vertical name is against the room above the values band (both in block units). */
function verticalRoom(n){const el=document.getElementById(n.id);if(!el)return null;const band=el.querySelector(':scope > .block-metrics'),room=el.clientHeight-(band?.offsetHeight||0)-12;
 const len=Math.max(0,...[...el.querySelectorAll(':scope > .head > *, :scope > .part-number')].map(x=>x.offsetHeight));return{room,len}} // the texts, not the head box (it keeps 20 more)
/** AQ40: the block keeps its size, so a name longer than the block gets smaller (title at least 12, as a resize allows); the
 *  sizes before are kept on the block and come back with 橫. */
function fitVerticalText(n){const r=verticalRoom(n);if(!r||!(r.room>0)||r.len<=r.room)return false;const f=r.room/r.len,t=diagramTheme(),a=n.appearance||{},af={...(n.afFont||{})};
 n.afTextDirKeep??={title:a.titleSize??null,subtitle:af.subtitle??null};n.appearance={...a,titleSize:Math.max(12,Math.floor((Number(a.titleSize)||t.title)*f))};af.subtitle=Math.max(8,Math.floor((Number(af.subtitle)||t.subtitle)*f));n.afFont=af;return true}
function restoreVerticalText(n){const k=n.afTextDirKeep;if(!k)return;delete n.afTextDirKeep;const a={...(n.appearance||{})},af={...(n.afFont||{})};
 if(k.title==null)delete a.titleSize;else a.titleSize=k.title;if(k.subtitle==null)delete af.subtitle;else af.subtitle=k.subtitle;n.appearance=a;n.afFont=af}
afRenderLayers[afRenderLayers.length]=verticalTextLayer;
function setTextDir(n,v){if(!n||(n.afTextDir==='v')===(v==='v'))return;if(v==='v')n.afTextDir='v';else{delete n.afTextDir;restoreVerticalText(n)}
 /* AQ40 (user 2026-12-13: B): only the text turns; the block keeps its size and its pins. Turning a wide block tall did
    not fit the grid next to its neighbours on the car template, the engine undid the change, and the status bar still
    said 「文字改為直書。」. A block is made thin and tall with its corner handle, as before. */
 const id=n.id;render();if(v==='v')for(let i=0;i<3&&fitVerticalText(n);i++)render();commit();inspector();const now=model.nodes.find(x=>x.id===id);
 if((now?.afTextDir==='v')!==(v==='v')){notify(tr('文字方向沒有改變。','The text direction did not change.'));return}
 const r=v==='v'?verticalRoom(now):null,long=r&&r.room>0&&r.len>r.room+1;
 notify(v!=='v'?tr('文字改為橫書。','Text set to horizontal.'):long?tr('文字改為直書；名稱比方塊長，請把方塊拉高。','Text set to vertical; the name is longer than the block: make the block taller.'):tr('文字改為直書。','Text set to vertical.'))}
function textDirRow(){const ins=document.getElementById('inspector');const n=selection?.type==='node'&&model.nodes.find(x=>x.id===selection.id);
 if(!ins||!n||n.afSym||n.afShape||n.afConn||!blockDesign())return;const size=(ins.querySelector('#ggNodeW')||ins.querySelector('#blockWidth'))?.closest('details');if(!size)return;
 const body=size.querySelector('.fb-group-body')||size;let row=body.querySelector(':scope > .v2f-textdir');
 if(!row){row=document.createElement('div');row.className='af24-orient v2f-textdir';const l=document.createElement('span');l.textContent=tr('文字方向','Text direction');const g=document.createElement('div');g.className='af24-seg';g.setAttribute('role','radiogroup');g.setAttribute('aria-label',tr('文字方向','Text direction'));
  for(const[v,zh,en]of[['h','橫','Horizontal'],['v','直','Vertical']]){const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.dataset.dir=v;b.textContent=tr(zh,en);b.onclick=()=>setTextDir(model.nodes.find(x=>x.id===selection?.id),v);g.append(b)}
  row.append(l,g);const free=body.querySelector(':scope > .af-free-row');if(free)free.after(row);else body.prepend(row)}
 for(const b of row.querySelectorAll('button'))b.setAttribute('aria-checked',String((n.afTextDir==='v'?'v':'h')===b.dataset.dir))}
if(typeof afSettle==='function')afSettle(260,textDirRow);
{const css=document.createElement('style');css.textContent='.block.v2f-vtext{display:flex;flex-direction:row-reverse;align-items:center;justify-content:center;gap:4px}.block.v2f-vtext>.head,.block.v2f-vtext>.part-number{writing-mode:vertical-rl;text-orientation:sideways;white-space:nowrap;margin:0}.block.v2f-vtext>.block-metrics{position:absolute;left:0;right:0;bottom:0}/* AQ40: the 版面 classes (af15-v-*: a column, the head 44-74 tall with padding, all !important) stacked the columns and pushed the name above a short block */.block.v2f-vtext.v2f-vtext{flex-direction:row-reverse!important;align-items:center!important;justify-content:center!important}.block.v2f-vtext.v2f-vtext>.head,.block.v2f-vtext.v2f-vtext>.part-number{min-height:0!important;padding:0!important;flex:none!important;width:auto!important}';document.head.append(css)}
window.afTextDir={set:(id,v)=>setTextDir(model.nodes.find(x=>x.id===id),v),room:id=>verticalRoom(model.nodes.find(x=>x.id===id))};
