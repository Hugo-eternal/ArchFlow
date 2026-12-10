/**
 * @patch GT1
 * @title 專案時程記住目前的檢視（時間軸／甘特）：存在設計層（與畫面位置同層），存檔、開檔、自動暫存、複製設計都保留；切換不進復原紀錄
 * @layer engine
 */
/* GT1 (2026-12-09, user: 使用者可以選擇用甘特圖／時間軸來起始時程規劃，自由切換顯示): a project schedule remembers which
 * view it is shown in. The value lives in the design's state next to the camera (storeWorkspace L547 keeps it), not in
 * the model, so undo / redo never switch the view and the schedule's own content is unchanged.
 * Saved as designs[].view = 'gantt' (L555); no field means the timeline, so existing files and golden files do not
 * change and older versions simply ignore the field. Loading accepts only 'gantt' (L559).
 * window.afScheduleView() reads the current design's view (null when it is not a schedule);
 * window.afScheduleView('timeline' | 'gantt') sets it, marks the project unsaved and fires 'af-schedule-view' on
 * document (detail: { view, design }) for the views that draw it (GT2). */
const SCHEDULE_VIEWS = ['timeline', 'gantt', 'events'];   // KD4: the event view (59i)
function afScheduleView(view) {
  const d = currentDesign();
  if (!d || d.type !== 'schedule') return null;
  const cur = d.state.view === 'gantt' || d.state.view === 'events' ? d.state.view : 'timeline';
  if (view === undefined) return cur;
  if (!SCHEDULE_VIEWS.includes(view)) throw Error('unknown schedule view: ' + view);
  if (view === cur) return cur;
  if (view === 'gantt' || view === 'events') d.state.view = view; else delete d.state.view;
  if (projectMeta.started) markDirty();
  document.dispatchEvent(new CustomEvent('af-schedule-view', { detail: { view, design: d.id } }));
  return view;
}
window.afScheduleView = afScheduleView;
