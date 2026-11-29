/**
 * @patch E1
 * @title 方塊文字方向「橫／直」：直書時名稱與副標題轉 90°，可畫出細長的 Source IC／TDDI
 * @layer engine
 */
// n.afTextDir==='v' (saved by validateDiagram, L359). A named render layer puts .v2f-vtext on the block; CSS turns
// the name and subtitle sideways (vertical-rl, sideways: every character rotated, as in a rotated label).
// The export (svgTextFromElement, L389) writes each column as one text rotated 90°.
function verticalTextLayer(next,...a){const r=next(...a);if(blockDesign())for(const n of model.nodes){const el=document.getElementById(n.id);if(el?.classList.contains('block'))el.classList.toggle('v2f-vtext',n.afTextDir==='v')}return r}
afRenderLayers[afRenderLayers.length]=verticalTextLayer;
function setTextDir(n,v){if(!n||(n.afTextDir==='v')===(v==='v'))return;if(v==='v')n.afTextDir='v';else delete n.afTextDir;
 // turn the block with its text: a wide block becomes tall for vertical text and back (pins keep their sides)
 const w=n.w,h=n.h;if(w&&h&&(v==='v'?w>h:h>w)){n.w=h;n.h=w;n.afFree=true;for(const p of n.ports)delete p.afGridOffset}
 render();commit();inspector();notify(v==='v'?tr('文字改為直書。','Text set to vertical.'):tr('文字改為橫書。','Text set to horizontal.'))}
function textDirRow(){const ins=document.getElementById('inspector');const n=selection?.type==='node'&&model.nodes.find(x=>x.id===selection.id);
 if(!ins||!n||n.afSym||n.afShape||n.afConn||!blockDesign())return;const size=(ins.querySelector('#ggNodeW')||ins.querySelector('#blockWidth'))?.closest('details');if(!size)return;
 const body=size.querySelector('.fb-group-body')||size;let row=body.querySelector(':scope > .v2f-textdir');
 if(!row){row=document.createElement('div');row.className='af24-orient v2f-textdir';const l=document.createElement('span');l.textContent=tr('文字方向','Text direction');const g=document.createElement('div');g.className='af24-seg';g.setAttribute('role','radiogroup');g.setAttribute('aria-label',tr('文字方向','Text direction'));
  for(const[v,zh,en]of[['h','橫','Horizontal'],['v','直','Vertical']]){const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.dataset.dir=v;b.textContent=tr(zh,en);b.onclick=()=>setTextDir(model.nodes.find(x=>x.id===selection?.id),v);g.append(b)}
  row.append(l,g);const free=body.querySelector(':scope > .af-free-row');if(free)free.after(row);else body.prepend(row)}
 for(const b of row.querySelectorAll('button'))b.setAttribute('aria-checked',String((n.afTextDir==='v'?'v':'h')===b.dataset.dir))}
if(typeof afSettle==='function')afSettle(260,textDirRow);
{const css=document.createElement('style');css.textContent='.block.v2f-vtext{display:flex;flex-direction:row-reverse;align-items:center;justify-content:center;gap:4px}.block.v2f-vtext>.head,.block.v2f-vtext>.part-number{writing-mode:vertical-rl;text-orientation:sideways;white-space:nowrap;margin:0}';document.head.append(css)}
window.afTextDir={set:(id,v)=>setTextDir(model.nodes.find(x=>x.id===id),v)};
