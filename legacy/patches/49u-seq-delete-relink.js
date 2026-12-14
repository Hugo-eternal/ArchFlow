/**
 * @patch PQ4
 * @title 上電時序：刪除一列時，依賴它的列（觸發來源與回落條件）改接到它的上一個條件並把它的延遲與上升時間併入，時間不變
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ4 (power-sequence audit 2026-12-14; user 2026-12-14: B): deleting a row re-linked the rows that waited on it only
 * by their source (after): the edge (開始上升／達標) was not carried over and the drop conditions (on.fall.after) were
 * not re-linked at all. X, which started at 13 ms, moved to 1 ms when its source was deleted; P's drop moved from 18 to
 * 11 ms while its menu said 「自己拉高之後」. Now every condition that waited on the deleted row (on, off and the drop)
 * takes the deleted row's own source and edge, and its delay grows by the deleted row's delay, plus its rise time when
 * the condition waited for the end of a rail's rise, so the times stay where they were. A condition whose new source
 * would be itself, or a row that stays H／L, starts at t = 0 instead. The notice says the times are unchanged. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ4 relink keeps the times',
    'for(let F of O.rails)for(let dt of["on","off"])F[dt].after===w&&(F[dt].after=Z[dt].after);',
    'for(let F of O.rails)for(const[dt,af2S]of[["on",F.on],["off",F.off],["on",F.on?.fall]]){if(!af2S||af2S.after!==w||F===Z)continue;const af2Z=Z[dt],af2R=Z.kind==="rail"&&af2S.edge!=="start"?Ht(af2Z.ramp):0;if(af2Z.hold||af2Z.after===F.id){af2S.after=null,af2S.edge="end";continue}af2S.delay=Math.round((Ht(af2S.delay)+Math.max(0,Ht(af2Z.delay))+af2R)*1e6)/1e6,af2S.after=af2Z.after||null,af2S.edge=af2Z.edge==="start"?"start":"end",af2S.lx=0,af2S.ly=0}');
  frameSrcFix('af2-seq-frame', 'PQ4 delete notice says the times stay',
    U('Y({text:c(`已刪除「${H?.name}」，相關列改接到它的上一個條件。`,`Deleted “${H?.name}”. Rows that waited on it now wait on its own trigger.`),undo:!0})'),
    U('Y({text:c(`已刪除「${H?.name}」，相關列改接到它的上一個條件，時間不變。`,`Deleted “${H?.name}”. Rows that waited on it now wait on its own trigger, at the same times.`),undo:!0})'));
}
