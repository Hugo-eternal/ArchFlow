/**
 * @patch N8
 * @title 未選取時右側面板的「圖面檢查」；AC4 起也檢查電氣規則：負載超過額定電流、電源接腳沒有連線、電壓不符
 * @layer engine
 */
/* N8: with nothing selected, the properties panel ends with a diagram check: wires drawn red, unnamed blocks, blocks without any wire and overlapping text boxes; each entry selects and shows the item */
/* AC4 (critique 2026-12-09, P1): the check only looked at drawing problems, so the automotive template's HV Buck at
 * 131 % of its rating showed 「✓ 沒有需要處理的項目」. It now also reads the figures on the blocks (the engine's load
 * estimate, window.afPowerLoad, which follows power wires only):
 * - a block whose downstream demand is above its labelled current;
 * - a power input pin with no wire, on a block that has other wires (a block with none is already listed as loose);
 * - a load (no efficiency, feeds nothing) labelled with a voltage more than 5 % (at least 0.1 V) away from its source's,
 *   when the source has one output (a multi-rail PMIC labels one voltage for several rails, so it is not compared).
 * Converters (an efficiency, or blocks that feed others) change voltage by design and are not compared. */
function electricalIssues(blocks,wired,nm){const L=window.afPowerLoad;if(!L)return[];const{fedBy,demand,num,amps,powerOut}=L;const over=[],unpowered=[],volt=[];
 const wiredPin=(n,p)=>model.edges.some(e=>(e.a.node===n.id&&e.a.port===p.id)||(e.b.node===n.id&&e.b.port===p.id));
 for(const n of blocks){
  const rating=num(n.current),need=rating?demand(n):null;
  if(need!==null&&need>Math.abs(rating)*1.0005)over.push({sel:{type:'node',id:n.id},text:nm(n)+tr('：≈ ',': ≈ ')+amps(need)+' / '+tr('額定 ','rated ')+amps(Math.abs(rating))+tr('（',' (')+Math.round(need/Math.abs(rating)*100)+tr('%）','%)')});
  if(wired.has(n.id))for(const p of n.ports||[])if(p.type==='power'&&!powerOut(p)&&!wiredPin(n,p))unpowered.push({sel:{type:'node',id:n.id},text:nm(n)+' · '+(p.name||'VIN')});
  const vs=num(n.voltage);if(vs===null||(n.ports||[]).filter(powerOut).length!==1)continue;
  for(const m of fedBy(n)){const vm=num(m.voltage);if(vm===null||num(m.efficiency)||fedBy(m).length)continue;
   if(Math.abs(vm-vs)>Math.max(.1,Math.abs(vs)*.05))volt.push({sel:{type:'node',id:m.id},text:nm(m)+tr('：',': ')+vm+tr(' V，接到 ',' V, fed by ')+nm(n)+tr('（',' (')+vs+tr(' V）',' V)')})}
 }
 return[{key:'over',label:tr('負載超過額定電流','Load above the rated current'),items:over},{key:'unpowered',label:tr('電源接腳沒有連線','Power pins without a wire'),items:unpowered},{key:'volt',label:tr('電壓不符','Voltage mismatch'),items:volt}]}
// AQ39: wires whose drawn route passes over a pin of another net (wires joined by a shared pin or junction are one net); [wire, "block · pin"]
function wiresOverPins(){const par=new Map(),key=r=>r.junction?'j:'+r.junction:r.node+'|'+r.port,root=k=>{while(par.get(k)!==k)k=par.get(k);return k},join=(a,b)=>{for(const k of[a,b])if(!par.has(k))par.set(k,k);const x=root(a),y=root(b);if(x!==y)par.set(x,y)};
 for(const e of model.edges)join(key(e.a),key(e.b));
 const pins=[];for(const n of model.nodes)for(const p of n.ports||[]){let at=null;try{at=anchor({node:n.id,port:p.id})}catch(e){}if(at)pins.push({k:n.id+'|'+p.id,at,name:((n.partNumber||n.title||n.ref||'').trim()||'?')+' · '+(p.name||'')})}
 const near=(u,v)=>Math.abs(u-v)<.5,on=(q,a,b)=>near(a.y,b.y)&&near(q.y,a.y)&&q.x>Math.min(a.x,b.x)-.5&&q.x<Math.max(a.x,b.x)+.5||near(a.x,b.x)&&near(q.x,a.x)&&q.y>Math.min(a.y,b.y)-.5&&q.y<Math.max(a.y,b.y)+.5;
 const out=[];for(const e of model.edges){const ps=routes.get(e.id)?.ps;if(!ps||routes.get(e.id).valid===false)continue;const net=root(key(e.a)),seen=new Set();
  for(let i=1;i<ps.length;i++)for(const q of pins){if(seen.has(q.k)||par.has(q.k)&&root(q.k)===net)continue;if(on(q.at,ps[i-1],ps[i])){seen.add(q.k);out.push([e,q.name])}}}
 return out}
function diagramIssues(){const named=n=>(n.partNumber||n.title||'').trim(),blocks=model.nodes.filter(n=>!n.afSym),wired=new Set(model.edges.flatMap(e=>[e.a.node,e.b.node]).filter(Boolean));
 const texts=[...document.querySelectorAll('#world .free-text')].map(el=>{const c=el.querySelector('.free-text-content');if(!c||!c.textContent.trim())return null;const r=document.createRange();r.selectNodeContents(c);return{id:el.dataset.textId,r:r.getBoundingClientRect()}}).filter(Boolean);
 const over=texts.filter((a,i)=>texts.some((b,j)=>j!==i&&a.r.left<b.r.right-1&&b.r.left<a.r.right-1&&a.r.top<b.r.bottom-1&&b.r.top<a.r.bottom-1));
 const edgeName=e=>{const end=r=>r.node?named(model.nodes.find(n=>n.id===r.node)||{})||'?':tr('分支','junction');return e.name||end(e.a)+' → '+end(e.b)};
 const nm=n=>named(n)||n.ref||tr('未命名方塊','Unnamed block');
 return[
  ...electricalIssues(blocks,wired,nm),
  {key:'red',label:tr('無法避開方塊的線路（紅色）','Wires that cannot avoid blocks (red)'),items:model.edges.filter(e=>routes.get(e.id)?.valid===false).map(e=>({sel:{type:'edge',id:e.id},text:edgeName(e)}))},
  {key:'unnamed',label:tr('沒有名稱的方塊','Blocks without a name'),items:blocks.filter(n=>!named(n)).map(n=>({sel:{type:'node',id:n.id},text:n.ref||tr('未命名方塊','Unnamed block')}))},
  {key:'loose',label:tr('沒有連線的方塊','Blocks without any wire'),items:blocks.filter(n=>!wired.has(n.id)).map(n=>({sel:{type:'node',id:n.id},text:named(n)||n.ref||tr('未命名方塊','Unnamed block')}))},
  {key:'texts',label:tr('重疊的文字框','Overlapping text boxes'),items:over.map(t=>({sel:{type:'text',id:t.id},text:((model.texts||[]).find(x=>x.id===t.id)?.text||'').split('\n')[0].slice(0,30)}))},
  /* AQ39 (user 2026-12-13): a wire that runs over a pin of another net looks connected to it */
  {key:'overpin',label:tr('線經過別的接腳','Wires over another pin'),items:wiresOverPins().map(([e,pin])=>({sel:{type:'edge',id:e.id},text:edgeName(e)+' · '+pin}))},
  /* AX3: a wire name that still sits on a block after the automatic placement (patch 78c), or was put there by hand */
  {key:'labels',label:tr('線路名稱被方塊遮住','Wire names covered by blocks'),items:(window.afLabelAvoid?.covered?.()||[]).map(id=>model.edges.find(e=>e.id===id)).filter(Boolean).map(e=>({sel:{type:'edge',id:e.id},text:edgeName(e)}))},
  /* AQ15 */{key:'labelwire',label:tr('線路名稱靠在其他線上','Wire names on another wire'),items:(window.afLabelAvoid?.onWires?.()||[]).map(id=>model.edges.find(e=>e.id===id)).filter(Boolean).map(e=>({sel:{type:'edge',id:e.id},text:edgeName(e)}))}
 ].filter(g=>g.items.length)}
/* AX6: suggestions, not problems — listed under 「建議」 after the problems (or after 「✓ 沒有需要處理的項目」) */
function diagramHints(){const named=n=>(n?.partNumber||n?.title||'').trim(),nm=n=>named(n)||n?.ref||tr('未命名方塊','Unnamed block');
 return[{key:'parallel',label:tr('可合併成一條的平行線','Parallel wires that could be one'),items:window.afParallel?.issues?.(nm)||[]}].filter(g=>g.items.length)}
function showIssue(sel){select(sel);let p=null;if(sel.type==='node'){const n=model.nodes.find(n=>n.id===sel.id);if(n){const s=size(n);p={x:n.x+s.w/2,y:n.y+s.h/2}}}else if(sel.type==='edge'){const ps=routes.get(sel.id)?.ps||[];if(ps.length)p=ps[Math.floor(ps.length/2)]}else if(sel.type==='text'){const t=(model.texts||[]).find(t=>t.id===sel.id);if(t)p={x:t.x+(t.w||0)/2,y:t.y+10}}if(p&&typeof focusPoint==='function')focusPoint(p)}
function checkRow(){const insp=document.getElementById('inspector');if(!insp)return;const show=blockDesign()&&!selection&&!window.afFrames?.selected?.()&&model.nodes.length>0&&!(window.afMulti?.size()>1);let row=document.getElementById('v2fCheck');
 if(!show){row?.remove();return}
 const groups=diagramIssues(),hints=diagramHints(),sig=JSON.stringify([...groups,...hints].map(g=>[g.key,g.items.map(i=>i.sel.id+i.text)]));if(row&&row.dataset.sig===sig&&insp.lastElementChild===row)return;
 row?.remove();row=document.createElement('section');row.id='v2fCheck';row.className='v2f-check';row.dataset.sig=sig;
 const title=document.createElement('div');title.className='section-title';title.textContent=tr('圖面檢查','Diagram check');row.append(title);
 if(!groups.length){const ok=document.createElement('p');ok.className='v2f-check-ok';ok.textContent=tr('✓ 沒有需要處理的項目','✓ Nothing to fix');row.append(ok)}
 groups.push(...hints.map((g,i)=>({...g,hint:true,first:i===0})));
 for(const g of groups){if(g.first){const t=document.createElement('p');t.className='v2f-check-sub';t.textContent=tr('建議','Suggestions');row.append(t)}const h=document.createElement('p');h.className='v2f-check-head'+(g.hint?' v2f-check-hint':'');h.textContent=g.label+' '+g.items.length;row.append(h);const list=document.createElement('div');list.className='v2f-check-list';for(const it of g.items.slice(0,8)){const b=document.createElement('button');b.type='button';b.textContent=it.text;b.title=tr('選取並顯示','Select and show');b.onclick=()=>showIssue(it.sel);list.append(b);if(it.act){const x=document.createElement('button');x.type='button';x.className='v2f-check-act';x.textContent=it.act.label;x.title=it.act.title||'';x.onclick=()=>it.act.run();list.append(x)}}if(g.items.length>8){const more=document.createElement('span');more.textContent=tr('另 '+(g.items.length-8)+' 項','+'+(g.items.length-8)+' more');list.append(more)}row.append(list)}
 insp.append(row)}
{const insp=document.getElementById('inspector');if(insp)new MutationObserver(checkRow).observe(insp,{childList:true})}
if(typeof afSettle==='function')afSettle(1100,checkRow);
/* v2-fix VA2: the check also follows the wires: after a redraw (wire names moved by AX3, routes changed) it is worked out again, once the drawing is quiet (a covered name listed before the names were placed stayed listed) */
let checkQ=0;afDrawPost.push(function checkAfterDraw(r){clearTimeout(checkQ);checkQ=setTimeout(checkRow,200);return r});
{const css=document.createElement('style');css.textContent='.v2f-check{margin:4px 0 0;padding-top:0}.v2f-check-ok{margin:6px 0 0;font-size:12px;color:#2F7A4F}.v2f-check-head{margin:10px 0 6px;font-size:12px;font-weight:600;color:#9A4A1E}.v2f-check-list{display:flex;flex-wrap:wrap;gap:4px}#inspector .v2f-check-list button{width:auto!important;margin:0!important;flex:0 1 auto;min-height:0!important;height:26px!important;line-height:24px;padding:0 9px!important;border:1px solid #D5DEE7!important;border-radius:13px!important;background:#fff;font-size:12px;color:#2F4558;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#inspector .v2f-check-list button:hover{border-color:#2B5C8A!important;background:#EAF1F8}.v2f-check-sub{margin:12px 0 0;font-size:11.5px;font-weight:600;color:#5b6b7c;letter-spacing:.02em}.v2f-check-head.v2f-check-hint{color:#2F4558;font-weight:500}#inspector .v2f-check-list button.v2f-check-act{border-color:#2B5C8A!important;color:#2B5C8A;font-weight:600}.v2f-check-list span{font-size:11.5px;color:#74859d;align-self:center}';document.head.append(css)}
window.afDiagramCheck={issues:diagramIssues,hints:diagramHints,show:showIssue,overPins:wiresOverPins};
