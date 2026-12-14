/**
 * @patch FQ30
 * @title 流程圖：沒有改到內容的動作不再佔一步復原；點目前的圖形種類不會重設大小；連續按方向鍵移動合併成一步
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ30 (flowchart audit 2026-12-14): every action went into the undo history, changed or not: a click on the colour a
 * step already had took one Ctrl+Z, a click on the shape it already had reset its size (180 wide back to 160, its x
 * moved from 40 to 50, undoing a tidy-up or a size set by hand), and moving a step with the arrow keys took one Ctrl+Z
 * per press (10 presses, 10 undos).
 * - The editor commit (kt) drops a document equal to the current one: nothing to undo, nothing redrawn.
 * - A click on the current shape does nothing.
 * - Arrow-key moves of the same selection less than 500 ms apart are one undo step (as long as nothing else came between
 *   and nothing was undone). */
frameSrcFix('af2-flow-frame', 'FQ30 an unchanged document is no undo step; arrow moves merge',
  'let g=s.current;g.past.push(u),g.past.length>120&&g.past.shift(),g.future=[],Xa(l),h(L=>L+1)}',
  'let g=s.current,af2m=window.af2Arrow,af2t=Date.now();window.af2Arrow=null;if(l===u||JSON.stringify(l)===JSON.stringify(u))return;' +
  'if(af2m&&af2m===window.af2LastArrow&&af2t-window.af2LastT<500&&g.past.length&&!g.future.length){window.af2LastT=af2t,Xa(l),h(L=>L+1);return}' +
  'window.af2LastArrow=af2m,window.af2LastT=af2t;g.past.push(u),g.past.length>120&&g.past.shift(),g.future=[],Xa(l),h(L=>L+1)}');
frameSrcFix('af2-flow-frame', 'FQ30 arrow moves are marked for merging',
  'It(k.nodes,D=>({x:D.x+R[0],y:D.y+R[1]}));return}',
  'window.af2Arrow=k.nodes.join()+(u.shiftKey?"/1":"/10");It(k.nodes,D=>({x:D.x+R[0],y:D.y+R[1]}));return}');
// a click on the shape the step has (FQ26 gave the shape buttons this body)
frameSrcFix('af2-flow-frame', 'FQ30 the current shape button does nothing',
  'onClick:()=>{let af2c=l==="connector"',
  'onClick:()=>{if(O.type===l)return;let af2c=l==="connector"');
