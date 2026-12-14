/**
 * @patch FC1
 * @title 流程圖開啟時用可讀的縮放（至少 80%，從最上方開始）；「適合畫面」按鈕仍縮到整張可見
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FC1: the flowchart editor fitted every opened chart into the window, so the 16-step example opened at 52% and its
 * 13 px labels read as about 7 px. Opening, loading an example and 整理版面 now keep at least 80% and show the top of the
 * chart (it scrolls from there); only the explicit 適合畫面 button (and window.__flow.fit) still fits the whole chart.
 * The editor's fit function Sr gets a second argument "full" that only those two callers pass. */
frameSrcFix('af2-flow-frame', 'FC1 fit signature', 'Sr=(l=d.current)=>{', 'Sr=(l=d.current,af2Full)=>{', 'FC1');   // FQ34: af2Full is read by the next fix
frameSrcFix('af2-flow-frame', 'FC1 readable zoom',
  'R=Math.max(.3,Math.min(1.25,g.width/(b-y),g.height/(H-B)));M({',
  'R=Math.max(.3,Math.min(1.25,g.width/(b-y),g.height/(H-B)));if(!af2Full&&R<.8){R=.8;M({z:R,x:Math.max(16,(g.width-(b-y)*R)/2)-y*R,y:16-B*R});return}M({', 'FC1');
frameSrcFix('af2-flow-frame', 'FC1 fit button', 'onClick:()=>Sr(),children:', 'onClick:()=>Sr(void 0,1),children:');
frameSrcFix('af2-flow-frame', 'FC1 fit api', 'fit:()=>Sr(),', 'fit:()=>Sr(void 0,1),');
