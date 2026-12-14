/**
 * @patch PQ18
 * @title 上電時序：觸發來源選單把會造成循環依賴的列停用並標「（會造成循環）」
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ18 (power-sequence audit 2026-12-14; user 2026-12-14: A): the trigger menu let a row wait on a row that (through
 * its own sources) waits on it. Only one row was then marked 「循環」; the others of the loop kept showing times, the
 * chart drew a rise before its trigger (5V0 at 2 ms, its source 12 V at 255.5 ms) and the step numbers skipped. The
 * menu now disables such rows and says why: a row is a loop for row X when following its sources (in the view's
 * mode) reaches X; a row that stays H／L ends the chain. A loop already in a file still shows 「循環」 as before. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ18 loop check helper',
    'var Ca=(t,a)=>',
    'var af2Loop=(d,a,id,M)=>{let k=M;for(let n=0;k&&n<=d.rails.length;n++){if(k.id===id)return!0;if(k[a]?.hold)return!1;const af=k[a]?.after;k=af?d.rails.find(q=>q.id===af):null}return!1},Ca=(t,a)=>');
  frameSrcFix('af2-seq-frame', 'PQ18 trigger menu disables rows that would loop',
    U('t.rails.filter(M=>M.id!==x.id).map(M=>fd(M)?[(0,T.jsxs)("option",{value:`${M.id}|end`,children:[M.name,xr(M,a)]},`${M.id}e`),(0,T.jsxs)("option",{value:`${M.id}|start`,children:[M.name,Be(M,a),c("（同時起點）"," (same start)")]},`${M.id}s`)]:(0,T.jsxs)("option",{value:`${M.id}|end`,children:[M.name,xr(M,a)]},M.id))'),
    U('t.rails.filter(M=>M.id!==x.id).map(M=>{const af2Y=af2Loop(t,a,x.id,M),af2Z=af2Y?c("（會造成循環）"," (would loop)"):"";return fd(M)?[(0,T.jsxs)("option",{value:`${M.id}|end`,disabled:af2Y,children:[M.name,xr(M,a),af2Z]},`${M.id}e`),(0,T.jsxs)("option",{value:`${M.id}|start`,disabled:af2Y,children:[M.name,Be(M,a),c("（同時起點）"," (same start)"),af2Z]},`${M.id}s`)]:(0,T.jsxs)("option",{value:`${M.id}|end`,disabled:af2Y,children:[M.name,xr(M,a),af2Z]},M.id)})'));
}
