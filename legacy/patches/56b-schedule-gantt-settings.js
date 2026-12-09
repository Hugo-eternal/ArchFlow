/**
 * @patch GT6
 * @title 甘特設定存在設計層（刻度，之後的收折）：存檔、開檔、複製設計、自動暫存都保留，不進復原紀錄；預設值不寫入檔案
 * @layer engine
 */
/* GT6 (2026-12-09, user: 甘特圖做時間收折，長遠規劃也不會太大; chose month / quarter scales, folding of empty periods
 * and folding of branches). How the Gantt chart is shown is design state, like the view (GT1): d.state.gantt, kept by
 * storeWorkspace (L547), duplicate (L552), projectData (L555, designs[].gantt) and loading (L559, through afGanttClean).
 * Undo never changes it. Settings at their default are not written, so files without folds or a scale change are as
 * before.
 *   zoom      'day' | 'week' (default) | 'month' | 'quarter'
 *   fold      { on: false, weeks: 4 }  (GT7: fold periods with no task for at least `weeks` weeks, 1–52)
 *   collapsed [lane numbers]          (GT8: branches folded into one summary row)
 * window.afGanttSettings() reads the current schedule's settings (defaults filled in; null when it is not a schedule);
 * window.afGanttSettings(patch) merges a patch, marks the project unsaved and fires 'af-gantt-settings' on document. */
const GANTT_ZOOMS = ['day', 'week', 'month', 'quarter'];
const GANTT_DEFAULT = () => ({ zoom: 'week', fold: { on: false, weeks: 4 }, collapsed: [] });
// the known, valid settings that differ from the defaults; null when nothing differs
function afGanttClean(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  if (GANTT_ZOOMS.includes(raw.zoom) && raw.zoom !== 'week') out.zoom = raw.zoom;
  const f = raw.fold;
  if (f && typeof f === 'object') {
    const weeks = Number.isInteger(f.weeks) && f.weeks >= 1 && f.weeks <= 52 ? f.weeks : 4;
    if (f.on === true || weeks !== 4) out.fold = { on: f.on === true, weeks };
  }
  if (Array.isArray(raw.collapsed)) {
    const lanes = [...new Set(raw.collapsed.filter(n => Number.isInteger(n) && n > 0 && n < 1000))].sort((a, b) => a - b).slice(0, 200);
    if (lanes.length) out.collapsed = lanes;
  }
  return Object.keys(out).length ? out : null;
}
function afGanttSettings(patch) {
  const d = currentDesign();
  if (!d || d.type !== 'schedule') return null;
  const def = GANTT_DEFAULT(), cur = d.state.gantt || {};
  const now = { zoom: cur.zoom || def.zoom, fold: { ...def.fold, ...(cur.fold || {}) }, collapsed: [...(cur.collapsed || [])] };
  if (patch === undefined) return now;
  if (patch.zoom !== undefined && !GANTT_ZOOMS.includes(patch.zoom)) throw Error('unknown zoom: ' + patch.zoom);
  const next = afGanttClean({ ...now, ...patch, fold: { ...now.fold, ...(patch.fold || {}) } });
  if (JSON.stringify(next) === JSON.stringify(d.state.gantt || null)) return afGanttSettings();
  if (next) d.state.gantt = next; else delete d.state.gantt;
  if (projectMeta.started) markDirty();
  document.dispatchEvent(new CustomEvent('af-gantt-settings', { detail: { design: d.id, settings: afGanttSettings() } }));
  return afGanttSettings();
}
window.afGanttClean = afGanttClean;
window.afGanttSettings = afGanttSettings;
