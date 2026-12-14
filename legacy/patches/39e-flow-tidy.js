/**
 * @patch FC2
 * @title 流程圖「整理版面」與 LCD 範例：層距收緊、主幹的方塊等寬（180）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FC2: the layout behind 整理版面 and the examples (D2 in the flowchart editor) left 60 px between ranks of 60 px boxes,
 * kept each shape's own default width (process 160, input/output 180, delay 140), and let the router pick the side of a
 * loop-back edge, which in the LCD example crossed the N branch. Now: 32 px between ranks; process, input/output,
 * subprocess, delay and document boxes narrower than 180 px become 180 px (wider ones and terminators, decisions,
 * connectors and notes keep their size), so the main column has one straight edge.
 * Loop-backs are still routed by the editor: forcing them to the left side (out of the left or the bottom of the box)
 * ran the line through the box beside or below it, because the router does not avoid boxes; that part was dropped.
 * The LCD example made from the start screen is laid out by the shell before the editor sees it; when the editor loads
 * that example untouched (same 16 boxes at the old positions; U2 reads every chart it opens) it lays it out again, so both ways look the same. */
const FC2_OLD_LCD = '60,40;40,140;50,260;60,380;50,500;40,620;50,740;40,920;50,1060;60,1180;50,1300;60,1420;280,900;280,1060;510,1060;520,1190';
frameSrcFix('af2-flow-frame', 'FC2 equal widths', 'function D2(t){let a=t.nodes.filter(',
  'function D2(t){t={...t,nodes:t.nodes.map(C=>/^(process|io|subprocess|delay|document)$/.test(C.type)&&C.w<180?{...C,w:180}:C)};let a=t.nodes.filter(');
frameSrcFix('af2-flow-frame', 'FC2 rank gap', 'X+=W+60}', 'X+=W+32}');
// U2 reads every chart the editor opens (the design, a loaded file); an untouched start-screen example is laid out again
frameSrcFix('af2-flow-frame', 'FC2 example from the start screen (1)', 'U2=(t,a)=>Ug(',
  `U2=(t,a)=>(g=>g.nodes.length===16&&g.nodes.map(n=>n.x+","+n.y).join(";")==="${FC2_OLD_LCD}"?D2(g):g)(Ug(`, 'FC2 example');   // FQ34: (1) opens a bracket (2) closes
frameSrcFix('af2-flow-frame', 'FC2 example from the start screen (2)', '"Untitled flowchart"));function Yg(', '"Untitled flowchart")));function Yg(', 'FC2 example');
