/**
 * @patch FQ14
 * @title 流程圖：很長、沒有空白的字（訊號名稱）在步驟內逐字換行（優先在 _ 後），不再超出圖形；文字變多步驟長高時，把正下方同一欄的步驟往下推，不再互相蓋住
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ14 (flowchart audit 2026-12-14): the editor's line wrap (ec) broke a word that did not fit only when it was not the
 * first on its line, so PANEL_VDD_ENABLE_TIMEOUT_CHECK stayed one 247 px line in a 160 px box (cut off in the export),
 * and a 50-character signal name made a 387 px line. A step whose text grew (60 → 120 px) then covered the next step
 * below it by 20 px, and the flow check said nothing.
 * Now a first word that does not fit is broken like the others (a character at a time, after an underscore when one
 * is in the second half of the part that fits), and when an edit makes a step taller so that it comes within 30 px
 * (room for an arrow) of the step below, every step below it that shares its column (overlapping it left to right) moves down by the growth, keeping
 * the gaps between them. */
frameSrcFix('af2-flow-frame', 'FQ14 the first word is broken too',
  '{n=s;continue}for(e.push(n.trimEnd()),n=d.trimStart();No(n,r)>a&&n.length>1;){let h=n.length-1;for(;h>1&&No(n.slice(0,h),r)>a;)h--;e.push',
  '{let af2f=!n.trim();n=s;if(!af2f||No(n.trimEnd(),r)<=a)continue;n=n.trimStart()}else e.push(n.trimEnd()),n=d.trimStart();for(;No(n,r)>a&&n.length>1;){let h=n.length-1;for(;h>1&&No(n.slice(0,h),r)>a;)h--;{let af2u=n.lastIndexOf("_",h-1);af2u>=h/2&&(h=af2u+1)}e.push');
frameSrcFix('af2-flow-frame', 'FQ14 a taller step pushes the steps below it',
  'kt=(l,u=d.current)=>{',
  'kt=(l,u=d.current)=>{{const af2P=new Map(u.nodes.map(o=>[o.id,o]));for(const g of l.nodes.filter(o=>{const p=af2P.get(o.id);return p&&o.h>p.h&&o.x===p.x&&o.y===p.y&&o.type!=="note"&&o.type!=="image"})){const p=af2P.get(g.id),dy=g.h-p.h,bot=p.y+p.h,under=o=>o.id!==g.id&&o.y>=bot&&o.x<g.x+g.w&&o.x+o.w>g.x;l.nodes.some(o=>under(o)&&o.y<g.y+g.h+30)&&(l={...l,nodes:l.nodes.map(o=>under(o)?{...o,y:o.y+dy}:o)})}}');
