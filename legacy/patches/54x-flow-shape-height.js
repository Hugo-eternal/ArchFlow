/**
 * @patch FQ26
 * @title 流程圖：改圖形種類時依文字重算高度（連接點只放 1–2 個字），開啟設計或檔案時補足放不下文字的高度
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ26 (flowchart audit 2026-12-14): changing a step's shape gave it the new shape's default size whatever its text:
 * a 3-line process made a decision had a line outside the diamond, made a connector (a 40 x 40 circle) all 8 lines lay
 * outside it; and a design or file whose steps were too low for their text (13 lines in 60 px) opened as it was.
 * - The shape buttons now give the step the height its text needs in the new shape (Jo, the rule typing uses), centred
 *   where it was. A connector holds a letter: a step with more than 2 characters made a connector takes the next free
 *   letter, with a notice (Ctrl+Z brings the text back).
 * - Loading a design (afFlowApi.load) or opening a file grows every step that is too low for its lines (never shrinks,
 *   and never to the type's default height alone). */
frameSrcFix('af2-flow-frame', 'FQ26 a new shape gets the height its text needs',
  'onClick:()=>It([O.id],u=>{let g=F[l],L=u.x+u.w/2,y=u.y+u.h/2;return{type:l,w:g.w,h:g.h,x:st(L-g.w/2),y:st(y-g.h/2)}})',
  'onClick:()=>{let af2c=l==="connector"&&[...String(O.text||"")].length>2?Jg("connector"):null;It([O.id],u=>{let g=F[l],L=u.x+u.w/2,y=u.y+u.h/2,af2h=l==="connector"?g.h:Jo({...u,type:l,w:g.w,h:g.h});return{type:l,w:g.w,h:af2h,x:st(L-g.w/2),y:st(y-af2h/2),...(af2c?{text:af2c}:{})}});af2c&&nt(r(`\\u9023\\u63A5\\u9EDE\\u53EA\\u653E 1\\u20132 \\u500B\\u5B57\\uFF0C\\u6587\\u5B57\\u6539\\u70BA\\u300C${af2c}\\u300D\\uFF1BCtrl\\uFF0BZ \\u53EF\\u5FA9\\u539F\\u539F\\u672C\\u7684\\u6587\\u5B57\\u3002`,`A connector holds 1-2 characters; its text is now ${af2c}. Ctrl+Z brings the text back.`))}');
// opening: every step too low for its text grows (never shrinks; a connector keeps its size)
// (the height its lines need, as Jo counts them, but not the type's default height: a step made lower by hand whose text
// fits stays as it is)
const FLOW_GROW = 'g={...g,nodes:g.nodes.map(af2n=>af2n.type==="image"||af2n.type==="connector"?af2n:{...af2n,h:Math.max(af2n.h,Math.min(400,Math.ceil((ec(af2n.text,rc(af2n)).length*18+(af2n.type==="decision"?46:22))/20)*20))})}';
frameSrcFix('af2-flow-frame', 'FQ26 loading a design grows steps too low for their text',
  'try{g=U2(u,r)}catch{g=N2(r)}e.current=l',
  'try{g=U2(u,r);' + FLOW_GROW + '}catch{g=N2(r)}e.current=l');
frameSrcFix('af2-flow-frame', 'FQ26 opening a file grows steps too low for their text',
  'let g=U2(JSON.parse(u.result),r);kt(g)',
  'let g=U2(JSON.parse(u.result),r);' + FLOW_GROW + ';kt(g)');
