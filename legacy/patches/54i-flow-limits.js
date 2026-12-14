/**
 * @patch FQ3
 * @title 流程圖：編輯器套用與存檔相同的上限（500 個圖形、1000 條連線、12 欄、欄寬 800、文字 300 字），超過時擋下並提示，不再存檔時無聲截掉
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ3 (flowchart audit 2026-12-14; user: A, the editor enforces the limits): the editor allowed more than the host keeps
 * (Pf, L5734 cleans every change it is given), so a save cut it without a word: 1024 shapes became 500 and 1024 links
 * 499 (Ctrl+A, Ctrl+D six times), 14 columns became 12, a 990 px column 800 (its steps then sat in the next column after
 * reopening), 360 characters of text 300; a link labelled 「是」 was stored as 「Y」 while the editor showed 「是」.
 * Every edit goes through kt; it now refuses an edit that would go past 500 shapes, 1000 links or 12 columns and says
 * so, and gives the document Pf's own cuts (text 300, label 60 trimmed with 是／yes → Y and 否／no → N, column title 40
 * and width 140–800, title 80), so what the editor shows is what is saved. The rename box and the 文字 box stop at the
 * same lengths, and dragging a column edge stops at 800. */
frameSrcFix('af2-flow-frame', 'FQ3 the limits on every edit',
  'kt=(l,u=d.current)=>{',
  U('kt=(l,u=d.current)=>{if(l.nodes.length>500&&l.nodes.length>u.nodes.length){nt(r("流程圖最多 500 個圖形，無法再新增。","A flowchart holds at most 500 shapes."));return}if(l.edges.length>1e3&&l.edges.length>u.edges.length){nt(r("流程圖最多 1000 條連線，無法再新增。","A flowchart holds at most 1000 links."));return}if((l.lanes?.length||0)>12&&l.lanes.length>(u.lanes?.length||0)){nt(r("最多 12 欄，無法再新增。","At most 12 columns."));return}' +
  '{const af2S=(s,n)=>s.length>n?s.slice(0,n).replace(/[\\ud800-\\udbff]$/,""):s,af2L=s=>{let p=String(s||"").trim();return af2S(/^(是|yes)$/i.test(p)?"Y":/^(否|no)$/i.test(p)?"N":p,60)};' +
  'if(l.nodes.some(o=>(o.text||"").length>300))l={...l,nodes:l.nodes.map(o=>(o.text||"").length>300?{...o,text:af2S(o.text,300)}:o)};' +
  'if(l.edges.some(e=>(e.label||"")!==af2L(e.label)))l={...l,edges:l.edges.map(e=>(e.label||"")!==af2L(e.label)?{...e,label:af2L(e.label)}:e)};' +
  'if(l.lanes?.some(a=>a.w>800||(a.title||"").length>40))l={...l,lanes:l.lanes.map(a=>a.w>800||(a.title||"").length>40?{...a,w:Math.min(800,a.w),title:af2S(a.title||"",40)}:a)};' +
  'if((l.title||"").length>80)l={...l,title:af2S(l.title,80)}}'));
frameSrcFix('af2-flow-frame', 'FQ3 the text box stops at 300',
  '("textarea",{rows:"3",value:O.text,', '("textarea",{rows:"3",maxLength:300,value:O.text,');
frameSrcFix('af2-flow-frame', 'FQ3 the rename box stops at the saved length',
  'className:"fl-edit",autoFocus:!0,value:v.value,',
  'className:"fl-edit",autoFocus:!0,maxLength:v.kind==="node"?300:v.kind==="edge"?60:v.kind==="lane"?40:80,value:v.value,');
frameSrcFix('af2-flow-frame', 'FQ3 a column is at most 800 wide',
  'et=Math.max(140,st(Q.w+ct.x-g.x))', 'et=Math.min(800,Math.max(140,st(Q.w+ct.x-g.x)))');
