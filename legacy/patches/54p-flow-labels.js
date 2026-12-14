/**
 * @patch FQ16
 * @title 流程圖：連線標籤避開步驟與其他連線（沿著連線找空位），判斷的長標籤不再蓋住菱形；匯出範圍包含標籤，不再被裁掉
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ16 (flowchart audit 2026-12-14): a link label sat at a fixed place: a decision's at 30 px from the exit, any other
 * at the middle of its link, wherever that was. A long label on a decision's side exit covered the diamond's tip, a
 * loop-back link ran through 「N：ID 錯誤」 (and, in both examples, through the N of 「ID 正確？」), and a label could
 * sit on a step. The export's bounds counted the links' points (± 30 / 12 px) but not their labels, so a long label at
 * the edge of the chart was cut by up to 37 px.
 * Now a label tries a few places along its link and takes the first that touches no step and no other link: a
 * decision's at max(30, half its width + 8) from the exit, then 20 and 40 px further (never past half the link);
 * any other at the middle, then 38／62／26／74／15／85 % of the way. If none is clear it stays at the first. The export
 * counts every label's box in its bounds. */
frameSrcFix('af2-flow-frame', 'FQ16 a label finds a clear place on its link',
  'D=R?E2(u,Math.min(30,T2(u)/2)):E2(u,T2(u)/2),z=Math.max(22,No(l.label,12,700)+14),Y=R?D.h?D.x:D.x+z/2+2:D.x,$=R&&D.h?D.y-12:D.y,',
  'z=Math.max(22,No(l.label,12,700)+14),af2T=T2(u),af2At=af2s=>{let af2p=E2(u,af2s);return{p:af2p,x:R?af2p.h?af2p.x:af2p.x+z/2+2:af2p.x,y:R&&af2p.h?af2p.y-12:af2p.y}},' +
  'af2Hit=af2c=>{let x0=af2c.x-z/2-2,x1=af2c.x+z/2+2,y0=af2c.y-12,y1=af2c.y+12;return d.current.nodes.some(n=>n.x<x1&&n.x+n.w>x0&&n.y<y1&&n.y+n.h>y0)||[...br.entries()].some(([af2i,af2q])=>af2i!==l.id&&af2q.some((a,i)=>{let b=af2q[i+1];return!!b&&Math.min(a.x,b.x)<x1&&Math.max(a.x,b.x)>x0&&Math.min(a.y,b.y)<y1&&Math.max(a.y,b.y)>y0}))},' +
  'af2B0=Math.min(Math.max(30,z/2+8),af2T/2),af2C=(R?[af2B0,af2B0+20,af2B0+40].filter((s,i)=>!i||s<=af2T/2):[.5,.38,.62,.26,.74,.15,.85].map(f=>f*af2T)),af2B=af2C.map(af2At).find(c=>!af2Hit(c))||af2At(af2C[0]),D=af2B.p,Y=af2B.x,$=af2B.y,');
frameSrcFix('af2-flow-frame', 'FQ16 the export counts the labels',
  'for(let z of br.values())for(let Y of z)y.push({x:Y.x-30,y:Y.y-12,w:60,h:24});',
  'for(let z of br.values())for(let Y of z)y.push({x:Y.x-30,y:Y.y-12,w:60,h:24});for(let z of g.querySelectorAll(".fl-edge > g > rect")){let x0=Math.floor(+z.getAttribute("x")),y0=Math.floor(+z.getAttribute("y"));y.push({x:x0,y:y0,w:Math.ceil(+z.getAttribute("x")+ +z.getAttribute("width"))-x0,h:Math.ceil(+z.getAttribute("y")+ +z.getAttribute("height"))-y0})}');
