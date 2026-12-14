/**
 * @patch FC4
 * @title 流程圖匯出的 PNG／SVG 上方加標題（流程圖名稱）與「流程圖 · 日期」
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FC4: the power-sequence export has a title and a date; the flowchart export was only the drawing. The export (Q2 in
 * the flowchart editor, used for both SVG and PNG) now adds a 56 px band above the drawing: the chart's name in 18 px
 * bold and 「流程圖 · 2026/12/08」 in 12 px, in the same font as the drawing. The band widens the image when the name is
 * longer than the drawing. A chart without a name exports as before. */
frameSrcFix('af2-flow-frame', 'FC4 title band',
  'let B=Math.min(...y.map(z=>z.x))-24,b=Math.min(...y.map(z=>z.y))-24,H=Math.max(...y.map(z=>z.x+z.w))+24,R=Math.max(...y.map(z=>z.y+z.h))+24;',
  'let af2Ti=String(Bt&&Bt.title()||u.title||"").trim(),B=Math.min(...y.map(z=>z.x))-24,b=Math.min(...y.map(z=>z.y))-24-(af2Ti?56:0),H=Math.max(...y.map(z=>z.x+z.w))+24,R=Math.max(...y.map(z=>z.y+z.h))+24;af2Ti&&(H=Math.max(H,B+No(af2Ti,18,700)+48));', 'FC4');   // FQ34: af2Ti is read by the next fix
frameSrcFix('af2-flow-frame', 'FC4 title text', 'g.insertBefore(D,g.firstChild),{text:',
  'g.insertBefore(D,g.firstChild),af2Ti&&(()=>{let N="http://www.w3.org/2000/svg",q=new Date(),E=(t,x,y,s,w,f)=>{let e=document.createElementNS(N,"text");for(let[k,v]of Object.entries({x,y,"font-size":s,"font-weight":w,fill:f,"font-family":de}))e.setAttribute(k,v);e.textContent=t;return e},G=document.createElementNS(N,"g");G.setAttribute("class","fl-export-title");G.append(E(af2Ti,B+24,b+30,18,700,"#14202C"),E(r("\\u6D41\\u7A0B\\u5716","Flowchart")+" \\xB7 "+q.getFullYear()+"/"+String(q.getMonth()+1).padStart(2,"0")+"/"+String(q.getDate()).padStart(2,"0"),B+24,b+48,12,500,"#5B6B7C"));g.insertBefore(G,D.nextSibling)})(),{text:', 'FC4');
