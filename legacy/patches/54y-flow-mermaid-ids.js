/**
 * @patch FQ27
 * @title 流程圖 Mermaid 匯出：圖形與欄的 id 依順序產生（不再撞名），加上圖名與圖形顏色
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ27 (flowchart audit 2026-12-14): the Mermaid ids were the step ids with everything but letters, digits and _ removed:
 * from a JSON file a-1 and a1 both became na (a link between them turned into a loop), Chinese ids all became n, lanes
 * L2 and L-2 were one subgraph. The export also had no chart title and every shape in Mermaid's default colour.
 * Ids are now n0, n1 … by position and lanes L0, L1 …; the title goes in Mermaid's front matter (title: "…") and each
 * shape gets a style line with the fill and line colours it has in the editor (its own or its type's). */
frameSrcFix('af2-flow-frame', 'FQ27 Mermaid ids by position, with the title',
  'i=h=>"n"+h.id.replace(/[^\\w]/g,""),o=["flowchart TD"]',
  'af2I=new Map(a.nodes.map((h,k)=>[h.id,k])),i=h=>"n"+af2I.get(h.id),o=[...(String(a.title||"").trim()?["---","title: "+JSON.stringify(String(a.title).replace(/\\s+/g," ").trim()),"---"]:[]),"flowchart TD"]');
frameSrcFix('af2-flow-frame', 'FQ27 Mermaid lane ids by position',
  'subgraph ${"L"+h.id.replace(/[^\\w]/g,"")}',
  'subgraph ${"L"+a.lanes.indexOf(h)}');
frameSrcFix('af2-flow-frame', 'FQ27 Mermaid shapes keep their colours',
  'return o.push(...s),o.join(`\n`)+`\n`}',
  'for(let h of a.nodes){let af2c=rr[h.color]||rr[ff[h.type]];af2c&&o.push(`  style ${i(h)} fill:${af2c.fill},stroke:${af2c.line}`)}return o.push(...s),o.join(`\n`)+`\n`}');
