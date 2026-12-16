/**
 * @patch S2
 * @title 浮動快捷列不遮住方塊、線路名稱與選取的項目：殼層定位後若有遮擋，改放到附近最空的位置
 * @layer shell
 * @anchor selected .af2-selbar
 * @anchor selected .zoomtools
 */
// The shell positions .af2-selbar with the CSS `translate` property. After it does, this picks the
// candidate spot (the shell's own, above / below the selection, just outside nearby blocks) that covers
// the least of the blocks, wire labels and the selected item, staying inside the canvas. The shell's own
// spot is kept when it covers nothing. Our value is remembered so the observer does not react to itself.
function selectionRect(){const v=view.getBoundingClientRect(),w=p=>({x:v.left+camera.x+p.x*camera.z,y:v.top+camera.y+p.y*camera.z});
 if(selection?.type==='node'){const el=document.getElementById(selection.id);return el?el.getBoundingClientRect():null}
 if(selection?.type==='edge'){const ps=routes.get(selection.id)?.ps;if(!ps?.length)return null;const q=ps.map(w),xs=q.map(p=>p.x),ys=q.map(p=>p.y);return{left:Math.min(...xs),top:Math.min(...ys),right:Math.max(...xs),bottom:Math.max(...ys)}}
 if(selection?.type==='text'){const el=document.querySelector(`.free-text[data-text-id="${CSS.escape(selection.id)}"]`);return el?el.getBoundingClientRect():null}
 return null}
function coverScore(r,obstacles){let s=0;for(const[o,wt]of obstacles){const w=Math.min(r.right,o.right)-Math.max(r.left,o.left),h=Math.min(r.bottom,o.bottom)-Math.max(r.top,o.top);if(w>0&&h>0)s+=w*h*wt}return s}
// AR18 (architecture re-audit 2026-12-16): with a wire selected the shell writes its own `translate` back on every frame,
// so the old guard (our value still there) failed every frame: the whole placement (every block, wire label and text box
// measured) ran ~60 times a second and the observer, the status of `settle()` in tests, never went quiet. Our spot is now
// applied through a CSS variable and an !important rule the shell's inline translate cannot override; the shell's value
// and what it depends on (bar size, selection and multi-selection, camera, undo depth) are remembered, so a frame where none changed costs one compare.
function selbarKey(cur,bar){return cur+'|'+bar.offsetWidth+'x'+bar.offsetHeight+'|'+(selection?.type||'')+':'+(selection?.id||'')+'|'+(window.afMulti?.ids?.().join(',')||'')+'|'+camera.x+','+camera.y+','+camera.z+'|'+past.length} // the bar's size and the multi-selection too: a second selected block changes the bar (wider) without moving the shell's spot
function placeSelbar(){const bar=document.querySelector('.af2-selbar');if(!bar||!blockDesign())return;const cur=bar.style.translate||'';
 const key=selbarKey(cur,bar);if(bar.dataset.v2fKey===key)return;bar.dataset.v2fKey=key;
 const sel=selectionRect(),m=/(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(cur);if(!sel||!m){selbarRelease(bar);return}
 // the box is drawn at our spot while one is applied: measure from there, place relative to the shell's own spot
 const shown=bar.dataset.v2fPlaced?/(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(bar.dataset.v2fPlaced):m;
 const tx=Number(m[1]),ty=Number(m[2]),r=bar.getBoundingClientRect(),W=r.width,H=r.height,offX=r.left-Number(shown[1]),offY=r.top-Number(shown[2]),x0s=tx+offX,y0s=ty+offY,v=view.getBoundingClientRect(),gap=10;
 const obstacles=[...[...document.querySelectorAll('#blocks .block')].map(e=>[e.getBoundingClientRect(),1]),...[...document.querySelectorAll('#edges .netlabel')].map(e=>[e.getBoundingClientRect(),3]),...[...document.querySelectorAll('#view .free-text')].map(e=>{const g=document.createRange();g.selectNodeContents(e);const b=g.getBoundingClientRect();return[b.width?b:e.getBoundingClientRect(),2]}),[sel,2],...[...document.querySelectorAll('.zoomtools,.af2-tips')].filter(e=>e.getClientRects().length).map(e=>[e.getBoundingClientRect(),4])]; // U4: also the zoom control and the tips card; CQ4: and the diagram's text (its glyphs, not the whole box)
 const near=obstacles.filter(([o])=>o.right>sel.left-W&&o.left<sel.right+W&&o.bottom>sel.top-200&&o.top<sel.bottom+200).map(([o])=>o);
 const cx=(sel.left+sel.right)/2,xs=[x0s,cx-W/2],ys=[y0s,sel.top-H-gap,sel.bottom+gap,...near.flatMap(o=>[o.top-H-gap,o.bottom+gap])];
 const clampX=x=>Math.max(v.left+8,Math.min(v.right-W-8,x)),clampY=y=>Math.max(v.top+8,Math.min(v.bottom-H-8,y));
 const score=(x,y)=>coverScore({left:x,top:y,right:x+W,bottom:y+H},obstacles),dist=(x,y)=>Math.abs(x+W/2-cx)+Math.abs(y+H/2-(sel.top+sel.bottom)/2);
 const here=score(x0s,y0s);if(here===0){selbarRelease(bar);return}
 let best={x:x0s,y:y0s,s:here,d:dist(x0s,y0s)};
 for(const x0 of xs)for(const y0 of ys){const x=clampX(x0),y=clampY(y0);if(Math.abs(y+H/2-(sel.top+sel.bottom)/2)>260)continue;const s=score(x,y),d=dist(x,y);if(s<best.s-1||(Math.abs(s-best.s)<=1&&d<best.d))best={x,y,s,d}}
 const next=`${Math.round(best.x-offX)}px ${Math.round(best.y-offY)}px`;if(next===cur){selbarRelease(bar);return}
 if(bar.dataset.v2fPlaced!==next){bar.dataset.v2fPlaced=next;bar.style.setProperty('--v2f-selbar-t',next)}}
function selbarRelease(bar){if(!bar.dataset.v2fPlaced)return;delete bar.dataset.v2fPlaced;bar.style.removeProperty('--v2f-selbar-t')}
{const css=document.createElement('style');css.textContent='.af2-selbar[data-v2f-placed]{translate:var(--v2f-selbar-t)!important}';document.head.append(css)}
const selbarWatch=new MutationObserver(()=>requestAnimationFrame(placeSelbar));let watchedBar=null;
function watchSelbar(){const bar=document.querySelector('.af2-selbar');if(bar===watchedBar)return;selbarWatch.disconnect();watchedBar=bar;if(bar){selbarWatch.observe(bar,{attributes:true,attributeFilter:['style']});requestAnimationFrame(placeSelbar)}}
onBodyChange(watchSelbar);watchSelbar();
window.afPlaceSelbar=placeSelbar;
// U4: the floating bar steps aside while a context menu is open (two menus for one item at once)
{const css=document.createElement('style');css.textContent='body:has(.af2-ctx[data-state=open]) .af2-selbar{visibility:hidden}';document.head.append(css)}
