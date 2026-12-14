/**
 * @patch FQ6
 * @title 流程圖：用方向鍵或拖欄寬讓步驟換到別欄時，步驟的負責單位跟著畫面更新（原本仍記在原欄，整理版面後被搬回去）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ6 (flowchart audit 2026-12-14): with 依負責單位分欄 on, a step moved into the next column with the arrow keys stayed
 * in its old column in the data (node.lane): Mermaid put it in the old subgraph and 整理版面 moved it back. Only the end of
 * a drag set the column (Ve: the column under the step's centre); arrows, 寬 and dragging a column edge did not. Every
 * edit goes through kt; it now gives each step the column under its centre, as the drag does (the same rule, so a
 * chart whose columns already match the drawing is not changed). */
frameSrcFix('af2-flow-frame', 'FQ6 the column follows the position on every edit',
  'kt=(l,u=d.current)=>{',
  'kt=(l,u=d.current)=>{if(l.lanes?.length&&l.nodes.some(o=>(o.lane||null)!==Ve(o,l.lanes)))l={...l,nodes:l.nodes.map(o=>{let v=Ve(o,l.lanes);return(o.lane||null)===v?o:{...o,lane:v}})};');
