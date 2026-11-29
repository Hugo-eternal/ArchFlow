/**
 * @patch N8
 * @title 未選取時右側面板的「圖面檢查」
 * @layer engine
 */
/* N8: with nothing selected, the properties panel ends with a diagram check: wires drawn red, unnamed blocks, blocks without any wire and overlapping text boxes; each entry selects and shows the item */
function diagramIssues(){const named=n=>(n.partNumber||n.title||'').trim(),blocks=model.nodes.filter(n=>!n.afSym),wired=new Set(model.edges.flatMap(e=>[e.a.node,e.b.node]).filter(Boolean));
 const texts=[...document.querySelectorAll('#world .free-text')].map(el=>{const c=el.querySelector('.free-text-content');if(!c||!c.textContent.trim())return null;const r=document.createRange();r.selectNodeContents(c);return{id:el.dataset.textId,r:r.getBoundingClientRect()}}).filter(Boolean);
 const over=texts.filter((a,i)=>texts.some((b,j)=>j!==i&&a.r.left<b.r.right-1&&b.r.left<a.r.right-1&&a.r.top<b.r.bottom-1&&b.r.top<a.r.bottom-1));
 const edgeName=e=>{const end=r=>r.node?named(model.nodes.find(n=>n.id===r.node)||{})||'?':tr('分支','junction');return e.name||end(e.a)+' → '+end(e.b)};
 return[
  {key:'red',label:tr('無法避開方塊的線路（紅色）','Wires that cannot avoid blocks (red)'),items:model.edges.filter(e=>routes.get(e.id)?.valid===false).map(e=>({sel:{type:'edge',id:e.id},text:edgeName(e)}))},
  {key:'unnamed',label:tr('沒有名稱的方塊','Blocks without a name'),items:blocks.filter(n=>!named(n)).map(n=>({sel:{type:'node',id:n.id},text:n.ref||tr('未命名方塊','Unnamed block')}))},
  {key:'loose',label:tr('沒有連線的方塊','Blocks without any wire'),items:blocks.filter(n=>!wired.has(n.id)).map(n=>({sel:{type:'node',id:n.id},text:named(n)||n.ref||tr('未命名方塊','Unnamed block')}))},
  {key:'texts',label:tr('重疊的文字框','Overlapping text boxes'),items:over.map(t=>({sel:{type:'text',id:t.id},text:((model.texts||[]).find(x=>x.id===t.id)?.text||'').split('\n')[0].slice(0,30)}))}
 ].filter(g=>g.items.length)}
function showIssue(sel){select(sel);let p=null;if(sel.type==='node'){const n=model.nodes.find(n=>n.id===sel.id);if(n){const s=size(n);p={x:n.x+s.w/2,y:n.y+s.h/2}}}else if(sel.type==='edge'){const ps=routes.get(sel.id)?.ps||[];if(ps.length)p=ps[Math.floor(ps.length/2)]}else if(sel.type==='text'){const t=(model.texts||[]).find(t=>t.id===sel.id);if(t)p={x:t.x+(t.w||0)/2,y:t.y+10}}if(p&&typeof focusPoint==='function')focusPoint(p)}
function checkRow(){const insp=document.getElementById('inspector');if(!insp)return;const show=blockDesign()&&!selection&&!window.afFrames?.selected?.()&&model.nodes.length>0&&!(window.afMulti?.size()>1);let row=document.getElementById('v2fCheck');
 if(!show){row?.remove();return}
 const groups=diagramIssues(),sig=JSON.stringify(groups.map(g=>[g.key,g.items.map(i=>i.sel.id+i.text)]));if(row&&row.dataset.sig===sig&&insp.lastElementChild===row)return;
 row?.remove();row=document.createElement('section');row.id='v2fCheck';row.className='v2f-check';row.dataset.sig=sig;
 const title=document.createElement('div');title.className='section-title';title.textContent=tr('圖面檢查','Diagram check');row.append(title);
 if(!groups.length){const ok=document.createElement('p');ok.className='v2f-check-ok';ok.textContent=tr('✓ 沒有需要處理的項目','✓ Nothing to fix');row.append(ok)}
 for(const g of groups){const h=document.createElement('p');h.className='v2f-check-head';h.textContent=g.label+' '+g.items.length;row.append(h);const list=document.createElement('div');list.className='v2f-check-list';for(const it of g.items.slice(0,8)){const b=document.createElement('button');b.type='button';b.textContent=it.text;b.title=tr('選取並顯示','Select and show');b.onclick=()=>showIssue(it.sel);list.append(b)}if(g.items.length>8){const more=document.createElement('span');more.textContent=tr('另 '+(g.items.length-8)+' 項','+'+(g.items.length-8)+' more');list.append(more)}row.append(list)}
 insp.append(row)}
{const insp=document.getElementById('inspector');if(insp)new MutationObserver(checkRow).observe(insp,{childList:true})}
if(typeof afSettle==='function')afSettle(1100,checkRow);
{const css=document.createElement('style');css.textContent='.v2f-check{margin:4px 0 0;padding-top:0}.v2f-check-ok{margin:6px 0 0;font-size:12px;color:#2F7A4F}.v2f-check-head{margin:10px 0 6px;font-size:12px;font-weight:600;color:#9A4A1E}.v2f-check-list{display:flex;flex-wrap:wrap;gap:4px}#inspector .v2f-check-list button{width:auto!important;margin:0!important;flex:0 1 auto;min-height:0!important;height:26px!important;line-height:24px;padding:0 9px!important;border:1px solid #D5DEE7!important;border-radius:13px!important;background:#fff;font-size:12px;color:#2F4558;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#inspector .v2f-check-list button:hover{border-color:#2B5C8A!important;background:#EAF1F8}.v2f-check-list span{font-size:11.5px;color:#74859d;align-self:center}';document.head.append(css)}
window.afDiagramCheck={issues:diagramIssues,show:showIssue};
