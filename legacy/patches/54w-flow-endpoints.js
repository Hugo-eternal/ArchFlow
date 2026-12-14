/**
 * @patch FQ25
 * @title 流程圖：連線端點落在圖形邊上（輸入／輸出的斜邊、文件的波浪底邊、等待圖形的圓弧旁）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ25 (flowchart audit 2026-12-14): a link ended where the shape's box has its side, not where the shape has its edge:
 * - an input/output (parallelogram, slant k = min(18, w/6)) has its left and right edges k/2 inside the box at mid height:
 *   links into its sides stopped 8.5 px short of the slant;
 * - a document's bottom is a wave whose middle is 0.12 h above the box: links left it 9 px below the shape;
 * - a delay's top and bottom edges end where its half circle starts (h/2 from the right); a link lined up with a step
 *   beside it could start over the arc, 7 px from it. The condition meant for that (delay, not t or b) sat in the branch
 *   that only handles t and b, so it never held.
 * Endpoints (Uo, used by the routes, the handles and the export) now sit on the drawn edge, and the range in which a
 * link may slide to line up (zg) stays on the straight part of each edge. */
frameSrcFix('af2-flow-frame', 'FQ25 endpoints on the drawn edge',
  'function Uo(t,a){let{x:r,y:e,w:i,h:o}=t;return{t:{x:r+i/2,y:e},r:{x:r+i,y:e+o/2},b:{x:r+i/2,y:e+o},l:{x:r,y:e+o/2}}[a]}',
  'function Uo(t,a){let{x:r,y:e,w:i,h:o}=t,af2k=t.type==="io"?Math.min(18,i/6)/2:0,af2b=t.type==="document"?o*.12:0;return{t:{x:r+i/2,y:e},r:{x:r+i-af2k,y:e+o/2},b:{x:r+i/2,y:e+o-af2b},l:{x:r+af2k,y:e+o/2}}[a]}');
frameSrcFix('af2-flow-frame', 'FQ25 lining up stays on the straight part of an edge',
  't.type==="io"?24:t.type==="delay"&&a!=="t"&&a!=="b"?t.h/2:10;return[t.x+e,t.x+t.w-e]}return t.type==="terminator"||t.type==="io"||t.type==="delay"&&a==="r"?null:[t.y+10,t.y+t.h-10]}',
  't.type==="io"?24:10;return[t.x+e,t.x+t.w-(t.type==="delay"?Math.max(e,t.h/2):e)]}return t.type==="terminator"||t.type==="io"||t.type==="delay"&&a==="r"?null:[t.y+10,t.y+t.h-(t.type==="document"?Math.max(10,t.h*.12+4):10)]}');
