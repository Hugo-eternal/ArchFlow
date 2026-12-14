/**
 * @patch PQ8
 * @title 上電時序：觸發來源選單顯示實際使用的來源（來源列改成非電源軌時改回「達標後」、複製可回落列時回落指向副本、找不到時顯示「（找不到的列）」）
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ8 (power-sequence audit 2026-12-14): the trigger menus showed another source than the one used.
 * - A row waiting on a rail's start (同時起點, edge "start") kept that edge when the rail became a control signal; only
 *   rails have a "start" option, so the menu fell back to 「上電起點（t = 0）」 while the time still came from the row (6 ms).
 *   Every change (Vt) now turns an edge "start" that points at a row that is not a rail into "end" (for signals both are
 *   the same time: only rails have a rise time), on, off and the drop condition alike.
 * - Duplicating a pulse whose drop waits on itself (「自己拉高之後」) kept the original id, so the copy dropped after the
 *   original (20 instead of 25) while its menu said 「自己…」. The copy's drop now waits on the copy.
 * - Should a source still not be in the list, the menu shows a disabled 「（找不到的列）」 instead of another choice. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ8 edge start only after a rail',
    'let Z=m2(O);return w(Z),',
    'let Z=m2(O);return w(Z),(af2D=>{const af2K=new Map(af2D.rails.map(r=>[r.id,r.kind]));for(const r of af2D.rails)for(const s of[r.on,r.off,r.on?.fall])s&&s.after&&s.after!==r.id&&s.edge==="start"&&af2K.get(s.after)!=="rail"&&(s.edge="end")})(Z),');
  frameSrcFix('af2-seq-frame', 'PQ8 duplicate drops after the copy',
    'F.id=H,F.name=c(',
    'F.on?.fall?.after===w&&(F.on.fall.after=H),F.id=H,F.name=c(');
  frameSrcFix('af2-seq-frame', 'PQ8 trigger menu shows a missing row',
    'children:[M.name,xr(M,a)]},M.id))})]})})',
    U('children:[M.name,xr(M,a)]},M.id))}),D.after&&!D.hold&&!t.rails.some(M=>M.id===D.after&&M.id!==x.id)?(0,T.jsx)("option",{value:`${D.after}|${D.edge==="start"?"start":"end"}`,disabled:!0,children:c("（找不到的列）","(missing row)")}):null]})})'));
  frameSrcFix('af2-seq-frame', 'PQ8 drop menu shows a missing row',
    'children:[M.name,xr(M,"on")]},M.id))]})})',
    U('children:[M.name,xr(M,"on")]},M.id)),L.after&&L.after!==x.id&&!t.rails.some(M=>M.id===L.after)?(0,T.jsx)("option",{value:`${L.after}|${L.edge==="start"?"start":"end"}`,disabled:!0,children:c("（找不到的列）","(missing row)")}):null]})})'));
}
