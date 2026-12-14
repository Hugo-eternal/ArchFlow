/**
 * @patch FQ18
 * @title 流程圖：「整理版面」時註解與圖片跟著最近的步驟移動（保持相對位置），不再被重新排好的步驟蓋住
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ18 (flowchart audit 2026-12-14; user: A): 整理版面 (D2) places only the steps (not notes, not pictures); those stayed
 * where they were while the steps moved, so a step could land on a note (a note at 40,120 was covered by step A moved
 * to 40,110). Now each note and picture keeps its offset from the step whose centre was nearest to it before, and moves
 * with that step. */
frameSrcFix('af2-flow-frame', 'FQ18 notes and pictures follow their nearest step',
  ';return{...t,lanes:x,nodes:V,edges:A}}',
  ';{const af2S=t.nodes.filter(o=>o.type!=="note"&&o.type!=="image"),af2N=new Map(V.map(o=>[o.id,o]));af2S.length&&(V=V.map(o=>{if(o.type!=="note"&&o.type!=="image")return o;let af2b=null,af2d=1/0;for(const s of af2S){const dx=s.x+s.w/2-o.x-o.w/2,dy=s.y+s.h/2-o.y-o.h/2,dd=dx*dx+dy*dy;dd<af2d&&(af2d=dd,af2b=s)}const af2n=af2N.get(af2b.id);return af2n.x===af2b.x&&af2n.y===af2b.y?o:{...o,x:st(o.x+af2n.x-af2b.x),y:st(o.y+af2n.y-af2b.y)}}))}return{...t,lanes:x,nodes:V,edges:A}}');
