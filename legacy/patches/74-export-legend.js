/**
 * @patch AD8
 * @title 匯出圖片可加入線路圖例（匯出視窗的「加入線路圖例」，記住上次的選擇）
 * @layer engine
 */
// A named afExportSteps step (O2: no wrapper). When the option is on and the diagram uses two or more wire
// kinds, the exported SVG (and so the PNG and the preview) grows 32 units at the top and gets the same
// legend as the canvas (LEGEND_KINDS, AD1c) at its top-left corner. Off by default; the choice is remembered.
const LEGEND_KEY='archflow-export-legend';
function exportLegendOn(){try{return localStorage.getItem(LEGEND_KEY)==='1'}catch{return false}}
function legendKinds(){if(!blockDesign())return[];const used=new Set(model.edges.map(e=>e.kind));const list=LEGEND_KINDS.filter(([k])=>used.has(k));return list.length>1?list:[]}
function syncLegendRow(){const t=document.getElementById('transparentExport')?.parentElement;if(!t)return null;let row=document.getElementById('v2fLegendRow');
 if(!row){row=document.createElement('label');row.className='export-check';row.id='v2fLegendRow';const i=document.createElement('input');i.type='checkbox';i.id='legendExport';
  i.onchange=()=>{try{localStorage.setItem(LEGEND_KEY,i.checked?'1':'0')}catch{}if(typeof updateReadability==='function')updateReadability()};row.append(i,document.createTextNode(''));t.after(row)}
 row.lastChild.textContent=tr('加入線路圖例','Include wire legend');row.firstChild.checked=exportLegendOn();
 row.hidden=document.getElementById('exportFormat')?.value==='json'||!legendKinds().length;return row}
function addExportLegend(result){const list=legendKinds();if(!list.length||!exportLegendOn()||!result?.source)return result;
 const NSV='http://www.w3.org/2000/svg',doc=new DOMParser().parseFromString(result.source,'image/svg+xml'),root=doc.documentElement,vb=(root.getAttribute('viewBox')||'').split(/\s+/).map(Number);if(vb.length!==4||vb.some(isNaN))return result;
 const[l,t,w,h]=vb,add=32,t2=t-add,h2=h+add,el=(n,a)=>{const e=doc.createElementNS(NSV,n);for(const k in a)e.setAttribute(k,a[k]);return e};
 const bg=[...root.children].find(e=>e.tagName==='rect'&&e.getAttribute('fill')==='#ffffff'&&+e.getAttribute('x')===l&&+e.getAttribute('y')===t);if(bg){bg.setAttribute('y',t2);bg.setAttribute('height',h2)}
 const textW=s=>[...s].reduce((a,c)=>a+(c.charCodeAt(0)>255?12:7),0),font='"Source Han Sans TC", "Noto Sans CJK TC", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif';
 const g=el('g',{class:'v2f-export-legend'}),y=t2+16,mid=y+13;let x=l+24+10;const items=[];
 for(const[k,zh,en]of list){const label=tr(zh,en);items.push(el('path',{d:`M${x} ${mid}h20`,stroke:styles[k].color,'stroke-width':Math.max(2,Math.round(styles[k].width)),'stroke-linecap':'round',fill:'none'}));const tx=el('text',{x:x+26,y:mid+4,fill:'#2F4558','font-family':font,'font-size':12});tx.textContent=label;items.push(tx);x+=26+textW(label)+16}
 g.append(el('rect',{x:l+24,y,width:x-16+10-(l+24),height:26,rx:6,fill:'#ffffff','fill-opacity':.92,stroke:'#D5DEE7'}),...items);root.append(g);
 root.setAttribute('viewBox',[l,t2,w,h2].join(' '));root.setAttribute('height',h2);
 return{...result,source:new XMLSerializer().serializeToString(root),height:h2}}
afExportSteps.push(function exportLegendStep(prev){return addExportLegend(prev)});
document.getElementById('exportFormat')?.addEventListener('change',syncLegendRow);
document.getElementById('exportBtn')?.addEventListener('click',syncLegendRow,true);
window.afExportLegend={sync:syncLegendRow,on:exportLegendOn,kinds:()=>legendKinds().map(x=>x[0])};
