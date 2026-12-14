/**
 * @patch FQ20
 * @title 流程圖：只改文字（打字、改名、改顏色）時不再重算全部連線路徑，步驟多時打字不再卡頓
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ20 (flowchart audit 2026-12-14; user: A): every change of the document recomputed the route of every link (br:
 * one Tg call per link, with every step and every route drawn so far as obstacles), also when only text changed: each
 * key typed in the 文字 box cost 52 ms at 100 steps, 139 ms at 200 and 794 ms at 500. The routes depend only on where
 * the steps are (position, size, shape) and on which link joins which sides, so they are now kept with a key made of
 * those and reused while it is the same; moving or resizing a step still recomputes them. */
frameSrcFix('af2-flow-frame', 'FQ20 the routes are kept while the geometry is the same',
  'br=(0,_.useMemo)(()=>{let l=new Map,u=[];',
  'br=(0,_.useMemo)(()=>{let af2K=o.nodes.map(n=>n.id+","+n.type+","+n.x+","+n.y+","+n.w+","+n.h).join(";")+"|"+o.edges.map(g=>g.id+","+g.from+","+g.to+","+(hc.get(g.id)||[]).join(",")).join(";");if(window.af2Routes?.k===af2K)return window.af2Routes.m;let l=new Map,u=[];');
frameSrcFix('af2-flow-frame', 'FQ20 the routes are kept (2)',
  'u.push({p:y[B-1],q:y[B],from:g.from,to:g.to})}return l},[o,hc,zt])',
  'u.push({p:y[B-1],q:y[B],from:g.from,to:g.to})}return window.af2Routes={k:af2K,m:l},l},[o,hc,zt])');
