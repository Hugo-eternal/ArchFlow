/**
 * @patch PQ27
 * @title 上電時序圖的刻度數字、步驟標籤、「≈ N ms」、「運作中」由 10.5 px、「可能回落」由 10 px 改為字級表的 11 px（AU7）
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ27 (power-sequence audit 2026-12-14): the chart's tick numbers, step labels, 「≈ N ms」 and 「運作中」 were 10.5 px and
 * 「可能回落」 10 px, sizes that are not in DESIGN.md's type scale (AU7 moved the other designs to 11 px). They are 11 px
 * now (times the editor's font factor, as before), and the widths measured for the label boxes, the 「≈」 note and the
 * 「可能回落」 room use the same size, so the boxes still fit their text. The colours of CT5 (49h) stay. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  const fix = (id, find, replace) => frameSrcFix('af2-seq-frame', 'PQ27 ' + id, U(find), U(replace));
  fix('step label box width', 'p=Math.max(30*g.fs,Ra(D,10.5*g.fs)+10*g.fs)', 'p=Math.max(30*g.fs,Ra(D,11*g.fs)+10*g.fs)');
  fix('drop label box width', 'x=Math.max(30*d.fs,Ra(v,10.5*d.fs)+10*d.fs)', 'x=Math.max(30*d.fs,Ra(v,11*d.fs)+10*d.fs)');
  fix('compressed note width', 'ms`,R(10.5)),lt=A-q/2>=', 'ms`,R(11)),lt=A-q/2>=');
  fix('compressed note', 'fontSize:R(10.5),fill:"#5F6C77",children:["≈ "', 'fontSize:R(11),fill:"#5F6C77",children:["≈ "');
  fix('running', 'fontSize:R(10.5),fill:"#5F6C77",children:c("運作中","running")', 'fontSize:R(11),fill:"#5F6C77",children:c("運作中","running")');
  fix('tick numbers', 'fontSize:R(10.5),fill:"#4A5765",children:et(y.t)', 'fontSize:R(11),fill:"#4A5765",children:et(y.t)');
  fix('step labels', 'fontSize:R(10.5),fontWeight:"600",fill:lt,children:A.text})]})]})]},`lab', 'fontSize:R(11),fontWeight:"600",fill:lt,children:A.text})]})]})]},`lab');
  fix('drop labels', 'fontSize:R(10.5),fontWeight:"600",fill:lt,children:A.text})]})]})]},`fall', 'fontSize:R(11),fontWeight:"600",fill:lt,children:A.text})]})]})]},`fall');
  fix('may drop', 'Ra(c("可能回落","may drop"),10*u)+4<o?(0,m.jsx)("text",{x:j,y:(n+l)/2+4*u,fontSize:10*u', 'Ra(c("可能回落","may drop"),11*u)+4<o?(0,m.jsx)("text",{x:j,y:(n+l)/2+4*u,fontSize:11*u');
}
