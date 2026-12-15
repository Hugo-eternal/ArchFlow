/**
 * @patch GT3
 * @title 甘特檢視可直接編輯：拖曳色條移動日期、拖左右邊緣改開始／結束、拖 ◆ 改截止日、在未設日期的列點一下設定日期（5 天）；←／→ 移動一天、Shift＋←／→ 改結束日、↑／↓ 選上下一個任務；每次一個復原步驟、Esc 取消拖曳；不推後後續任務
 * @layer shell
 * @anchor editor #view
 */
/* GT3 (2026-12-09, user: 拖曳不要自動推後後續任務): the Gantt chart (GT2, 57-schedule-gantt.js) edits the dates it shows.
 *  - drag a bar: both dates move by whole days; drag within 7 px of its left / right end: only the start / end moves
 *    (never past the other end); drag a ◆ deadline: the deadline moves; a tooltip shows the new dates while dragging;
 *    near the chart's left / right edge it scrolls, and the scrolled distance counts;
 *  - press on the row of a task without dates: it becomes a 5-day range starting on that day (a deadline task
 *    without a date gets that day as its deadline);
 *  - ← / → move the selected task by a day, Shift + ← / → change its end date (a deadline moves either way);
 *    ↑ / ↓ select the task in the row above / below. These keys do not reach the timeline's own arrow handling
 *    (which would move the hidden card);
 *  - each drag, press or key is one undo step (the model is changed in place and committed once, at the end);
 *    Esc during a drag puts the dates back; a press that does not move changes nothing.
 *  - GT7: with empty periods folded, a bar stops at a break on the side it came from (open the break to go across).
 * Later tasks are never moved. A new overlap shows at once in red (GT2) and in 需注意, and the notice says so;
 * 一鍵順延 in the overview still shifts them when wanted. While dragging, the scale of the chart is held (GT.lock in
 * 57) so the bar stays under the pointer. window.afGanttEdit: { shift(id, days, end?), setRange(id, start, days?) }. */
const GTE = { drag: null };
const gteDate = n => { const t = new Date(n * 864e5); return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0'); };
const gteTask = id => model.nodes.find(n => n.id === id);
const gteDates = n => ({ startDate: n.startDate, endDate: n.endDate, deadline: n.deadline, timeType: n.timeType });
const gteSame = (a, b) => ['startDate', 'endDate', 'deadline', 'timeType'].every(k => (a[k] || '') === (b[k] || ''));
function gteDesc(n) {
  const sp = gtSpan(n);
  if (!sp) return tr('未設日期', 'no dates');
  if (n.timeType === 'deadline') return tr('截止 ', 'due ') + gtMD(sp[0]);
  const d = sp[1] - sp[0] + 1;
  return gtMD(sp[0]) + ' → ' + gtMD(sp[1]) + ' · ' + tr(d + ' 天', d + (d === 1 ? ' day' : ' days'));
}
// the dates of `orig` moved by k days in `mode` ('move' | 'start' | 'end'); null when the task has no usable dates
function gteMoved(orig, mode, k) {
  if (orig.timeType === 'deadline') { const d = gtDay(orig.deadline); return d === null ? null : { deadline: gteDate(d + k) }; }
  if (orig.timeType !== 'range') return null;
  // SQ14: a range with one date is moved as that day; the missing date is filled in (it could not be dragged or moved)
  const s0 = gtDay(orig.startDate), e0 = gtDay(orig.endDate), s = s0 ?? e0, e = e0 ?? s0;
  if (s === null) return null;
  if (s0 === null || e0 === null) { if (mode === 'start') return { startDate: gteDate(Math.min(s + k, e)), endDate: gteDate(e) }; if (mode === 'end') return { startDate: gteDate(s), endDate: gteDate(Math.max(e + k, s)) }; }
  if (mode === 'start') return { startDate: gteDate(Math.min(s + k, e)) };
  if (mode === 'end') return { endDate: gteDate(Math.max(e + k, s)) };
  return { startDate: gteDate(s + k), endDate: gteDate(e + k) };
}
// SQ15: dates moved in the Gantt chart stay in the range the date fields take (SD10: ten years either side of this year)
function gteInRange(next) {
  const r = window.afScheduleDates?.range?.();
  return !r || !next || Object.values(next).every(v => typeof v !== 'string' || !/^\d{4}-/.test(v) || (v >= r.min && v <= r.max));
}
const gteRangeNote = () => { const r = window.afScheduleDates.range(); notify(tr('日期需在 ' + r.min.replace(/-/g, '/') + '–' + r.max.replace(/-/g, '/') + ' 之間。', 'Dates must be between ' + r.min + ' and ' + r.max + '.')); };
// GT7: new dates never overlap a folded (closed) period; the bar stops at the break, on the side it came from
function gteClampFolds(before, next, mode) {
  const folds = (GT.lock?.folds || []).filter(f => !f.open);
  if (!folds.length || !next) return next;
  const span = o => o.timeType === 'deadline' ? [gtDay(o.deadline), gtDay(o.deadline)] : [gtDay(o.startDate), gtDay(o.endDate)];
  const [s0, e0] = span(before);
  let out = { ...next };
  for (const f of folds) {
    const [s, e] = span({ ...before, ...out });
    if (s === null || e > f.e && s > f.e || e < f.s) continue;            // clear of this fold
    const fromRight = s0 > f.e;
    if (before.timeType === 'deadline') { out = { deadline: gteDate(fromRight ? f.e + 1 : f.s - 1) }; continue; }
    if (mode === 'start') out = { startDate: gteDate(Math.min(f.e + 1, e)) };
    else if (mode === 'end') out = { endDate: gteDate(Math.max(f.s - 1, s)) };
    else { const k = fromRight ? f.e + 1 - s : f.s - 1 - e; out = { startDate: gteDate(s + k), endDate: gteDate(e + k) }; }
  }
  return out;
}
// one undo step for the task's new dates (already in the model); tells what changed and whether it now overlaps
function gteDone(n, before) {
  if (gteSame(before, gteDates(n))) return false;
  render(); commit();
  try { inspector(); } catch (e) { /* the panel redraws with the next selection */ }
  const overlap = [n, ...model.edges.filter(e => e.a?.node === n.id).map(e => gteTask(e.b?.node)).filter(Boolean)]
    .some(t => (window.afScheduleIssues?.(t) || []).some(i => i.kind === 'conflict'));
  notify((n.title || tr('任務', 'Task')) + tr('：', ': ') + gteDesc(n)
    + (overlap ? tr('。與前後任務的日期重疊，後續任務不會自動順延（可用「一鍵順延」）。', '. It overlaps a linked task; later tasks are not moved (use Shift tasks to clear).') : ''));
  return true;
}
function gteTip(text, x, y) {
  const box = document.querySelector('#view > .v2f-gantt');
  if (!box) return;
  let tip = box.querySelector(':scope > .v2f-gt-tip');
  if (!text) { tip?.remove(); return; }
  if (!tip) { tip = document.createElement('div'); tip.className = 'v2f-gt-tip'; tip.setAttribute('role', 'status'); box.append(tip); }
  const r = box.getBoundingClientRect();
  tip.textContent = text;
  // SQ30: kept inside the visible part of the chart: left of the pointer near the right edge, below it near the top
  const px = x - r.left + box.scrollLeft, py = y - r.top + box.scrollTop, w = tip.offsetWidth, h = tip.offsetHeight;
  let left = px + 14, top = py - 34;
  if (left + w > box.scrollLeft + box.clientWidth - 8) left = px - 14 - w;
  left = Math.max(box.scrollLeft + 4, left);
  if (top < box.scrollTop + 4) top = py + 20;
  top = Math.min(top, box.scrollTop + box.clientHeight - h - 4);
  tip.style.left = left + 'px';
  tip.style.top = top + 'px';
}
// which part of a bar the pointer is on
function gteMode(g, n, x) {
  if (n.timeType !== 'range') return 'move';
  const bar = g.querySelector('rect')?.getBoundingClientRect();
  if (!bar) return 'move';
  const edge = Math.min(7, bar.width / 3);
  return x - bar.left < edge ? 'start' : bar.right - x < edge ? 'end' : 'move';
}
window.addEventListener('pointerdown', e => {
  if (e.button !== 0 || GTE.drag || !gtActive() || !GT.geo) return;
  const g = e.target.closest?.('#view > .v2f-gantt .v2f-gt-body g.v2f-gt-task');
  const n = g && gteTask(g.dataset.id);
  if (!n) return;
  e.preventDefault();
  const before = gteDates(n);
  if (!gtSpan(n)) {
    // a row without dates: five days from the day pressed
    const svg = g.ownerSVGElement.getBoundingClientRect(), d = Math.floor(GT.geo.inv(e.clientX - svg.left));   // GT7: folds taken out
    Object.assign(n, n.timeType === 'deadline' ? { deadline: gteDate(d) } : { timeType: 'range', startDate: gteDate(d), endDate: gteDate(d + 4) });
    select({ type: 'node', id: n.id });
    gteDone(n, before);
    gtFocusSel();   // SQ21
    return;
  }
  const mode = gteMode(g, n, e.clientX);
  if (!gteMoved(before, mode, 0)) return;
  GTE.drag = { n, mode, day0: GT.geo.inv(e.clientX - g.ownerSVGElement.getBoundingClientRect().left), before };
  GT.lock = { a: GT.geo.a, b: GT.geo.b, folds: GT.geo.folds };   // GT7: the folds hold still too
  if (selection?.id !== n.id) select({ type: 'node', id: n.id });
}, true);
window.addEventListener('pointermove', e => {
  const d = GTE.drag;
  if (!d) {
    // the pointer tells which part of a bar a drag would change
    const g = gtActive() && e.target.closest?.('#view > .v2f-gantt .v2f-gt-body g.v2f-gt-task'), n = g && gteTask(g.dataset.id);
    if (n) g.style.cursor = !gtSpan(n) ? 'copy' : gteMode(g, n, e.clientX) === 'move' ? 'grab' : 'ew-resize';
    return;
  }
  // near the left / right edge the chart scrolls; the scrolled distance counts as moved
  const box = document.querySelector('#view > .v2f-gantt'), r = box.getBoundingClientRect(), names = box.querySelector('.v2f-gt-names')?.offsetWidth || 0;
  if (e.clientX > r.right - 32) box.scrollLeft += 12; else if (e.clientX < r.left + names + 32) box.scrollLeft -= 12;
  // the day under the pointer now, against the day under it at the start (a break counts as the day beside it)
  const chart = box.querySelector('.v2f-gt-body svg').getBoundingClientRect();
  const next = gteClampFolds(d.before, gteMoved(d.before, d.mode, Math.round(GT.geo.inv(e.clientX - chart.left) - d.day0)), d.mode);
  if (next && gteInRange(next) && !gteSame({ ...d.n, ...next }, d.n)) { Object.assign(d.n, next); gtDraw(); }
  gteTip(gteDesc(d.n), e.clientX, e.clientY);
});
function gteEnd(cancel) {
  const d = GTE.drag;
  if (!d) return;
  GTE.drag = null; GT.lock = null;
  gteTip(null);
  if (cancel) Object.assign(d.n, d.before);
  if (cancel || !gteDone(d.n, d.before)) gtDraw();
  gtFocusSel();   // SQ21: the task pressed takes the keyboard
}
window.addEventListener('pointerup', () => gteEnd(false));
window.addEventListener('pointercancel', () => gteEnd(true));
window.addEventListener('keydown', e => {
  if (GTE.drag) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); gteEnd(true); notify(tr('已取消拖曳。', 'Drag cancelled.')); } return; }
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || e.ctrlKey || e.metaKey || e.altKey || !gtActive() || editingText(e) || widgetKeys(e)) return;   // SQ11: not on a focused radio group (scale, view)
  if (document.querySelector('[role=dialog]:not([hidden]), dialog[open]')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const order = gtRows().flatMap(g => g.tasks), cur = selection?.type === 'node' ? order.findIndex(n => n.id === selection.id) : -1;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    const i = cur < 0 ? 0 : Math.max(0, Math.min(order.length - 1, cur + (e.key === 'ArrowUp' ? -1 : 1)));
    // drawn now, as Enter on a row does (57): the chart was redrawn on the next frame, so for that frame the keyboard
    // focus stayed on the row left behind (schedule.keyboard failed about 1 run in 10, 2026-12-15)
    if (order[i]) { select({ type: 'node', id: order[i].id }); gtDraw(); }
    return;
  }
  if (cur < 0) return;
  gteShift(order[cur], e.key === 'ArrowLeft' ? -1 : 1, e.shiftKey);
}, true);
function gteShift(n, days, end) {
  const before = gteDates(n), next = gteMoved(before, end ? 'end' : 'move', days);
  if (!next) { notify(tr('這個任務還沒有日期；在甘特圖上它那一列點一下就能設定。', 'This task has no dates yet; press on its row in the Gantt chart to set them.')); return false; }
  if (!gteInRange(next)) { gteRangeNote(); return false; }
  Object.assign(n, next);
  return gteDone(n, before);
}
{
  const css = document.createElement('style');
  css.textContent = `.v2f-gantt>.v2f-gt-tip{position:absolute;z-index:5;pointer-events:none;background:#14202C;color:#fff;font-size:12px;font-weight:500;padding:4px 8px;border-radius:6px;white-space:nowrap}
html[data-af-gantt] .v2f-gantt .v2f-gt-body g.v2f-gt-task{touch-action:none}`;
  document.head.append(css);
}
window.afGanttEdit = {
  shift: (id, days, end = false) => { const n = gteTask(id); return !!n && gteShift(n, days, end); },
  setRange(id, start, days = 5) {
    const n = gteTask(id), s = gtDay(start);
    if (!n || s === null || days < 1) return false;
    const before = gteDates(n);
    Object.assign(n, { timeType: 'range', startDate: gteDate(s), endDate: gteDate(s + days - 1) });
    return gteDone(n, before);
  },
};
