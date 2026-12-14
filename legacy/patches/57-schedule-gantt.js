/**
 * @patch GT2
 * @title 專案時程甘特檢視（顯示）：工具列「時間軸｜甘特」切換；甘特依主線／分支分組、週（預設）／日縮放、今天線、里程碑、依賴箭頭、衝突與逾期標示、未設日期的任務一列；點選與時間軸、屬性面板同步
 * @layer shell
 * @anchor editor .af2-cmdbar
 * @anchor editor #view
 * @anchor schedule .af2-cmdbar [data-cmd="auto"]
 */
/* GT2 (2026-12-09, user: 使用者可以選擇用甘特圖／時間軸來起始時程規劃，自由切換顯示; demo docs/demo/schedule-gantt-fishbone.html).
 * The schedule's own canvas is a horizontal timeline. 「時間軸｜甘特」 at the start of the toolbar switches the design's
 * view (window.afScheduleView, GT1). The Gantt chart is drawn over #view from the same model.nodes / model.edges:
 *  - rows grouped by graphLane (0 = main line, then each branch), ordered by graphDepth then start date;
 *  - bars from startDate to endDate (both days included), coloured by afStatus; a deadline task or an afMilestone is ◆;
 *  - an arrow from each task's end to the next task's start; it is red when the engine's own check (issues(), the
 *    one behind 需注意, exposed as window.afScheduleIssues at L3394) says the task starts on or before that predecessor
 *    ends; a task with a conflict is outlined red, an overdue one amber (the reasons are in the bar's tooltip);
 *  - a task without dates keeps its row with 「未設日期」;
 *  - week (default, user 2026-12-09) or day scale; a dashed line marks today.
 * Clicking a bar or a row name selects the task through the engine (select), so the inspector edits it and the
 * timeline shows the same selection. The Gantt chart redraws whenever the engine redraws #world (MutationObserver),
 * so every edit, undo and selection shows at once; there is no wrapper around render. Timeline-only tools (自動調整,
 * 依日期比例, 磁吸, 適合畫面, 新增文字), the zoom buttons and the floating selection bar (placed at the timeline card)
 * are hidden while the Gantt chart is shown; the inspector keeps every task action.
 * Dragging to change dates is GT3. window.afGantt: { active(), rows(), zoom(z?), draw() }. */
const GT = { q: 0 };
const GT_TAIL = 56;   // SQ35: room under the last row, so the 「操作提示」 button (81) does not cover it
const GT_DW = { day: 22, week: 9, month: 3, quarter: 1 };   // px per day (GT6: month and quarter)
const gtZoom = () => window.afGanttSettings?.()?.zoom || 'week';
const GT_COL = { done: '#2E6E62', doing: '#2B5C8A', todo: '#5F6C77', none: '#8794A3', mile: '#9A6A26', bad: '#B8321F', late: '#B26A00', sel: '#1E4A73', today: '#33414F' };   // SD6: today is graphite; red is for conflicts
// SQ35: parsed as an ISO date, so the years 0000-0099 are not read as 1900-1999 (Date.UTC does that), and a day that
// does not exist is no date, as on the timeline (scheduleDay)
const gtDay = s => { if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null; const v = Date.parse(s + 'T00:00:00Z'); return Number.isFinite(v) && new Date(v).toISOString().slice(0, 10) === s ? v / 864e5 : null; };
const gtToday = () => { const t = new Date(); return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5; };
const gtMD = n => { const t = new Date(n * 864e5); return String(t.getUTCMonth() + 1).padStart(2, '0') + '/' + String(t.getUTCDate()).padStart(2, '0'); };
const gtYMD = n => (new Date(n * 864e5).getUTCFullYear() !== new Date(gtToday() * 864e5).getUTCFullYear() ? new Date(n * 864e5).getUTCFullYear() + '/' : '') + gtMD(n);   // SQ35: the year when it is not this year
const gtEsc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function gtActive() {
  return typeof isSchedule === 'function' && isSchedule() && window.afScheduleView?.() === 'gantt' && !document.querySelector('#startScreen:not([hidden])');
}
// [start, end] in days, or null; a deadline is one day; an end before its start is drawn as its start day
function gtSpan(n) {
  if (n.timeType === 'range') { const s = gtDay(n.startDate), e = gtDay(n.endDate); return s === null || e === null ? (s ?? e) === null ? null : [s ?? e, s ?? e] : [s, Math.max(s, e)]; }
  if (n.timeType === 'deadline') { const e = gtDay(n.deadline); return e === null ? null : [e, e]; }
  return null;
}
// CR2: a branch is named after its first task (「分支 1 · EVT 驗證」; 「分支 1」 when that task has no title), or by the
// name given to its work stream (SD3), and has one
// colour: the branch colour set on the timeline, or the default branch green. The colour marks the branch header, its
// rows in the task list and the left edge of its bars; the bar itself stays in its status colour.
const GT_LANE = '#497B78';
function gtRows() {
  const lanes = [...new Set(model.nodes.map(n => n.graphLane || 0))].sort((a, b) => a - b);
  return lanes.map((lane, i) => {
    const tasks = model.nodes.filter(n => (n.graphLane || 0) === lane).sort((a, b) => (a.graphDepth || 0) - (b.graphDepth || 0) || (gtSpan(a)?.[0] ?? 1e9) - (gtSpan(b)?.[0] ?? 1e9));
    const first = String(tasks[0]?.title || '').trim();
    return {
      lane, tasks,
      // SD3: a work stream named in the task panel (afStream on its first task) keeps that name
      name: String(tasks[0]?.afStream || '').trim() || (lane === 0 ? tr('主線', 'Main line') : tr('分支 ' + i, 'Branch ' + i) + (first ? ' · ' + first : '')),
      color: lane === 0 ? null : tasks.find(n => n.branchColor)?.branchColor || GT_LANE,
    };
  });
}
// text styles as attributes, so an exported SVG looks the same without the page's CSS
const GT_TXT = {
  // SQ33: dates in #4F6175 reach 4.5:1 also on the shaded weekend and group bands
  date: 'font-size="12" fill="#4F6175"', month: 'font-size="12" font-weight="600" fill="#14202C"',
  lab: 'class="lab" font-size="12" font-weight="500" fill="#14202C"', in: 'class="in" font-size="12" font-weight="600" fill="#fff"',
  unset: 'class="unset" font-size="12" font-style="italic" fill="#607386"',
  today: 'class="today" font-size="12" font-weight="600" fill="#33414F" paint-order="stroke" stroke="#fff" stroke-width="4"',
};
/* The chart for the screen (gtDraw) and for export (afGanttSvg, GT5): scale, rows and the SVG of the header and body.
 * opts: { zoom, sel (selected task id), minH (body at least this tall), fit (export: the scale covers the tasks only, and
 * today only when it falls inside), lock (GT3: hold the start of the scale) }. */
function gtChart(opts = {}) {
  const groups = gtRows(), spans = model.nodes.map(gtSpan).filter(Boolean), today = gtToday();   // KD9: the tasks alone set the scale (a late key date stretched it, and the export grew past what a PNG can hold)
  const zoom = GT_DW[opts.zoom] ? opts.zoom : 'week', dw = GT_DW[zoom], wide = zoom === 'month' || zoom === 'quarter', RH = 34, GH = 26, HH = 44, sel = opts.sel || null;
  let a, b;
  if (opts.fit && spans.length) { a = Math.min(...spans.map(s => s[0])) - 3; b = Math.max(...spans.map(s => s[1])) + Math.max(3, Math.ceil(64 / dw)); }   // room for the last label
  else { a = spans.length ? Math.min(...spans.map(s => s[0]), today) - 3 : today - 3; b = spans.length ? Math.max(...spans.map(s => s[1]), today) + Math.max(10, Math.ceil(64 / dw)) : today + Math.max(28, Math.ceil(240 / dw)); }
  if (wide) { const t = new Date(a * 864e5), m = zoom === 'quarter' ? Math.floor(t.getUTCMonth() / 3) * 3 : t.getUTCMonth(); a = Date.UTC(t.getUTCFullYear(), m, 1) / 864e5; }
  else a -= (new Date(a * 864e5).getUTCDay() + 6) % 7;
  if (opts.lock) { a = opts.lock.a; b = Math.max(b, opts.lock.b); }   // GT3: the scale holds still under a drag
  // GT7: empty periods folded into a narrow break (57b); a drag keeps the folds it started with
  const folds = opts.lock ? opts.lock.folds || [] : gtFolds(spans, !opts.fit || (today >= a && today <= b) ? today : null, a, b, opts.fold);
  let map = gtMap(a, b, dw, folds);
  // CR3: on screen the grid runs to the right edge (more days after the last task; the folds stay as they are)
  if (opts.minW && map.W + dw <= opts.minW && !opts.lock) {
    // SD6: but at most one period of the scale past the last task (or today): at 季 the grid ran on for years
    const end = Math.max(today, ...spans.map(s => s[1])), cap = end + { day: 14, week: 28, month: 92, quarter: 184 }[zoom];
    const nb = Math.min(b + Math.floor((opts.minW - map.W) / dw), Math.max(b, cap));
    if (nb > b) { b = nb; map = gtMap(a, b, dw, folds); }
  }   // never past it: no sideways scrolling
  const X = map.X, W = map.W, rowY = {};
  let y = 0; const layout = [];
  // GT8: a folded branch is its header and one summary row; its tasks' arrows end on that row
  const shut = new Set((opts.collapsed || []).filter(l => l > 0)), laneOf = n => n.graphLane || 0, colorOf = new Map(groups.map(g => [g.lane, g.color]));
  const used = { status: new Set(), mile: false, bad: false, late: false, kd: kdShown().length > 0 };   // CR2: what the export legend lists
  if (used.kd) { const plan = kdGanttPlan(X, dw, W, a, b); layout.push({ kd: true, y, h: plan.h, plan }); y += plan.h; }   // KD1: the key-date row on top (KD7: one or two levels)
  for (const g of groups) {
    const closed = shut.has(g.lane);
    layout.push({ g, y, closed }); y += GH;
    if (closed) { layout.push({ sum: g, y }); for (const n of g.tasks) rowY[n.id] = y; y += RH; continue; }
    for (const n of g.tasks) { layout.push({ n, y }); rowY[n.id] = y; y += RH; }
  }
  const H = Math.max(y + 24, opts.minH || 0);
  // header: months and Mondays
  let head = '';
  // GT7: a label that would run under a break is left out (its tick line stays)
  const breakAt = folds.filter(f => !f.open).map(f => X(f.s)), crowded = x => breakAt.some(bx => bx >= x && bx - x < 40);
  const yearLabel = y => tr(y + ' 年', String(y)), tickDay = t => t.getUTCDate() === 1 && (zoom === 'month' || t.getUTCMonth() % 3 === 0);
  for (let d = a; d <= b; d++) {
    if (map.folded(d)) continue;
    const t = new Date(d * 864e5), x = X(d);
    // GT7: right after a break, say which month (and year) the chart is in again
    if (d > a && map.folded(d - 1)) {
      const was = new Date((d - 1) * 864e5), y0 = folds.find(f => f.e === d - 1)?.s, yearBefore = y0 === undefined ? was.getUTCFullYear() : new Date(y0 * 864e5).getUTCFullYear();
      if (wide && !tickDay(t)) head += `<text x="${x + 4}" y="37" ${GT_TXT.date}>${zoom === 'month' ? tr((t.getUTCMonth() + 1) + ' 月', t.toLocaleString('en', { month: 'short', timeZone: 'UTC' })) : 'Q' + (Math.floor(t.getUTCMonth() / 3) + 1)}</text>`;
      if (wide ? t.getUTCFullYear() !== yearBefore && !(t.getUTCMonth() === 0 && t.getUTCDate() === 1) : t.getUTCDate() !== 1)
        head += `<text x="${x + 4}" y="15" ${GT_TXT.month}>${wide ? yearLabel(t.getUTCFullYear()) : tr(t.getUTCFullYear() + ' 年 ' + (t.getUTCMonth() + 1) + ' 月', t.toLocaleString('en', { month: 'short', timeZone: 'UTC' }) + ' ' + t.getUTCFullYear())}</text>`;
    }
    if (wide) {
      // month / quarter: years on top, months or quarters below
      if (tickDay(t)) head += `<line x1="${x}" x2="${x}" y1="22" y2="${HH}" stroke="#DCE3EC"/>` + (crowded(x) ? '' : `<text x="${x + 4}" y="37" ${GT_TXT.date}>${zoom === 'month' ? tr((t.getUTCMonth() + 1) + ' 月', t.toLocaleString('en', { month: 'short', timeZone: 'UTC' })) : 'Q' + (t.getUTCMonth() / 3 + 1)}</text>`);
      const nextYear = Date.UTC(t.getUTCFullYear() + 1, 0, 1) / 864e5;
      if ((t.getUTCMonth() === 0 && t.getUTCDate() === 1) || (d === a && (nextYear - a) * dw > 60)) head += `<text x="${x + 4}" y="15" ${GT_TXT.month}>${yearLabel(t.getUTCFullYear())}</text>`;
      continue;
    }
    if (t.getUTCDay() === 1) head += `<line x1="${x}" x2="${x}" y1="22" y2="${HH}" stroke="#DCE3EC"/>` + (crowded(x) ? '' : `<text x="${x + 4}" y="37" ${GT_TXT.date}>${gtMD(d)}</text>`);
    const nextMonth = Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1) / 864e5;
    if (t.getUTCDate() === 1 || (d === a && (nextMonth - a) * dw > 96)) head += `<text x="${x + 4}" y="15" ${GT_TXT.month}>${tr(t.getUTCFullYear() + ' 年 ' + (t.getUTCMonth() + 1) + ' 月', t.toLocaleString('en', { month: 'short', timeZone: 'UTC' }) + ' ' + t.getUTCFullYear())}</text>`;
  }
  // body: weekends, grid, group bands
  let g = '';
  for (let d = a; d <= b; d++) {
    if (map.folded(d)) continue;
    const t = new Date(d * 864e5), wd = t.getUTCDay(), x = X(d);
    if (wide) { if (tickDay(t)) g += `<line x1="${x}" x2="${x}" y1="0" y2="${H}" stroke="#E3E8EF"/>`; continue; }
    if (wd === 0 || wd === 6) g += `<rect x="${x}" y="0" width="${dw}" height="${H}" fill="#F6F8FB"/>`;
    if (wd === 1) g += `<line x1="${x}" x2="${x}" y1="0" y2="${H}" stroke="#E3E8EF"/>`;
    else if (opts.zoom === 'day') g += `<line x1="${x}" x2="${x}" y1="0" y2="${H}" stroke="#F0F3F7"/>`;
  }
  for (const r of layout) g += r.kd ? '' : r.g ? `<rect x="0" y="${r.y}" width="${W}" height="${GH}" fill="#EEF2F7"/>` : `<line x1="0" x2="${W}" y1="${r.y + RH}" y2="${r.y + RH}" stroke="#EEF1F5"/>`;
  if (used.kd) g += gtKdBody(layout.find(r => r.kd), H, W);   // KD1: behind the arrows and bars
  // dependency arrows (behind the bars)
  const issuesOf = n => { try { return window.afScheduleIssues?.(n) || []; } catch (e) { return []; } };
  for (const e of model.edges) {
    const A = model.nodes.find(n => n.id === e.a?.node), B = model.nodes.find(n => n.id === e.b?.node);
    if (!A || !B || !(A.id in rowY) || !(B.id in rowY)) continue;
    if (laneOf(A) === laneOf(B) && shut.has(laneOf(A))) continue;   // GT8: inside a folded branch
    const sa = gtSpan(A), sb = gtSpan(B); if (!sa || !sb) continue;
    const first = model.edges.find(x => x.b?.node === B.id) === e, bad = first && issuesOf(B).some(i => i.kind === 'conflict');
    const ya = rowY[A.id] + RH / 2, yb = rowY[B.id] + RH / 2;
    const xe = A.timeType === 'deadline' ? X(sa[1]) + dw / 2 + 8 : X(sa[1] + 1), xs = B.timeType === 'deadline' ? X(sb[0]) + dw / 2 - 9 : X(sb[0]);
    const d = xs >= xe + 14 ? `M${xe} ${ya}H${xe + 7}V${yb}H${xs - 2}` : `M${xe} ${ya}H${xe + 7}V${yb + (yb > ya ? -RH / 2 : RH / 2)}H${xs - 9}V${yb}H${xs - 2}`;
    g += `<path d="${d}" fill="none" stroke="${bad ? GT_COL.bad : '#8C99A6'}" stroke-width="${bad ? 1.6 : 1.2}" marker-end="url(#v2fGtArrow${bad ? 'Bad' : ''})"/>`;
  }
  // bars, milestones and undated rows
  for (const r of layout) {
    if (r.sum) { g += gtSummaryBar(r.sum, r.y, RH, X, dw, issuesOf); continue; }   // GT8
    if (!r.n) continue;
    const n = r.n, sp = gtSpan(n), cy = r.y + RH / 2, iss = issuesOf(n), isSel = n.id === sel;
    const out = iss.some(i => i.kind === 'conflict') ? GT_COL.bad : iss.length ? GT_COL.late : null;
    if (out === GT_COL.bad) used.bad = true; else if (out) used.late = true;
    const tip = gtEsc([n.title, ...iss.map(i => i.text)].join('\n'));
    if (!sp) { g += `<g class="v2f-gt-task" data-id="${gtEsc(n.id)}"><rect x="0" y="${r.y}" width="${W}" height="${RH}" fill="transparent"/><text x="${opts.fit ? 8 : X(today) + 8}" y="${cy + 4}" ${GT_TXT.unset}>${tr('未設日期', 'No dates')}</text><title>${tip}</title></g>`; continue; }
    if (n.timeType === 'deadline') {
      const x = X(sp[0]) + dw / 2;
      used.mile = true;
      g += `<g class="v2f-gt-task" data-id="${gtEsc(n.id)}"><rect x="${x - 12}" y="${r.y}" width="24" height="${RH}" fill="transparent"/><path d="M${x} ${cy - 9}L${x + 9} ${cy}L${x} ${cy + 9}L${x - 9} ${cy}Z" fill="${GT_COL.mile}" stroke="${isSel ? GT_COL.sel : out || '#fff'}" stroke-width="${isSel || out ? 2.5 : 1.5}"/><text x="${x + 14}" y="${cy + 4}" ${GT_TXT.lab}>${gtMD(sp[0])}</text><title>${tip}</title></g>`;
      continue;
    }
    const st = GT_COL[n.afStatus] ? n.afStatus : 'none', light = st === 'todo' || st === 'none', x = X(sp[0]), w = (sp[1] - sp[0] + 1) * dw, days = sp[1] - sp[0] + 1;
    // SD7: a milestone reads as its date (◆ at the end of the bar), not as a duration
    // SQ14: a range with one date is drawn on that day, labelled as missing the other one
    const half = n.timeType === 'range' && (gtDay(n.startDate) === null) !== (gtDay(n.endDate) === null);
    const label = n.afMilestone ? gtMD(sp[1]) : half ? (gtDay(n.endDate) === null ? tr('未設結束', 'no end') : tr('未設開始', 'no start')) : tr(days + ' 天', days + (days === 1 ? ' day' : ' days')), inside = w > 46 && !n.afMilestone && !half;
    // DV3: an outside label starts after the dependency arrow's turn (xe + 7, above), which ran through its first character
    const lx = inside ? x + 8 : x + w + (n.afMilestone ? 14 : model.edges.some(e => e.a?.node === n.id) ? 13 : 6);
    used.status.add(st); if (n.afMilestone) used.mile = true;
    g += `<g class="v2f-gt-task" data-id="${gtEsc(n.id)}"><rect x="${x}" y="${cy - 10}" width="${w}" height="20" rx="4" fill="${GT_COL[st]}" fill-opacity="${light ? 0.32 : 1}" stroke="${isSel ? GT_COL.sel : out || 'none'}" stroke-width="${isSel || out ? 2.5 : 0}"/>`
      + (n.graphLane ? `<rect x="${x}" y="${cy - 10}" width="4" height="20" rx="1" fill="${gtEsc(colorOf.get(n.graphLane) || GT_LANE)}"/>` : '')
      + `<text x="${lx}" y="${cy + 4}" ${inside && !light ? GT_TXT.in : GT_TXT.lab}>${label}</text>`
      + (n.afMilestone ? `<path d="M${x + w} ${cy - 8}L${x + w + 8} ${cy}L${x + w} ${cy + 8}L${x + w - 8} ${cy}Z" fill="${GT_COL.mile}" stroke="#fff" stroke-width="1.5"/>` : '')
      + `<title>${tip}</title></g>`;
  }
  const marks = gtFoldMarks(folds, X, H, HH);
  head += marks.head; g = marks.body + g;   // the break bands go behind everything else
  if (!opts.fit || (today >= a && today <= b)) {
    const tx = X(today) + dw / 2;
    g += `<line x1="${tx}" x2="${tx}" y1="0" y2="${H}" stroke="${GT_COL.today}" stroke-dasharray="3 3"/>`;
    g += `<text x="${tx + 5}" y="${H - 8}" ${GT_TXT.today}>${tr('今天', 'Today')} ${gtMD(today)}</text>`;
  }
  const defs = ['', 'Bad'].map(k => `<marker id="v2fGtArrow${k}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="${k ? GT_COL.bad : '#8C99A6'}"/></marker>`).join('');
  for (const r of layout) if (r.sum) for (const n of r.sum.tasks) { const i = issuesOf(n); if (i.some(x => x.kind === 'conflict')) used.bad = true; else if (i.length) used.late = true; }
  return { a, b, dw, X, inv: map.inv, folds, W, H, HH, RH, GH, layout, head, body: g, defs, sel, used };
}
function gtDraw() {
  const box = gtBox();
  if (!box) return;
  const on = gtActive();
  if (on) document.documentElement.dataset.afGantt = '1'; else delete document.documentElement.dataset.afGantt;
  gtLongMode(on);   // CR3 (57d): left panel and the timeline underneath
  gtSeg();
  if (!on) return;
  const NAMES = gtNamesW(box);
  // GT8: a task selected inside a folded branch opens that branch
  const st = window.afGanttSettings?.(), selN = selection?.type === 'node' ? model.nodes.find(n => n.id === selection.id) : null;
  if (selN && selN.graphLane && st?.collapsed.includes(selN.graphLane)) { gtToggleLane(selN.graphLane); return; }
  const zoom = gtZoom(), c = gtChart({ zoom, fold: st?.fold, collapsed: st?.collapsed, sel: selection?.type === 'node' ? selection.id : null, minH: (box.clientHeight || 400) - 44 - 2 - GT_TAIL, minW: (box.clientWidth || 900) - NAMES - 2, lock: GT.lock });
  const laneCol = new Map(c.layout.filter(r => r.g).map(r => [r.g.lane, r.g.color]));
  const names = c.layout.map(r => r.kd ? `<div class="grp kd" style="height:${r.h}px"><span>${tr('關鍵日期', 'Key dates')}</span></div>` : r.g ? gtLaneHead(r, c.GH)
    : r.sum ? gtLaneSummaryName(r, c.RH)
    : `<div class="v2f-gt-task row${r.n.id === c.sel ? ' sel' : ''}" data-id="${gtEsc(r.n.id)}" style="height:${c.RH}px${r.n.graphLane ? ';box-shadow:inset 3px 0 0 ' + gtEsc(laneCol.get(r.n.graphLane) || GT_LANE) : ''}"><i style="background:${GT_COL[GT_COL[r.n.afStatus] ? r.n.afStatus : 'none']}"></i><span title="${gtEsc(r.n.title || tr('未命名任務', 'Untitled task'))}">${gtEsc(r.n.title || tr('未命名任務', 'Untitled task'))}</span></div>`).join('');
  const keep = box.dataset.drawn ? [box.scrollLeft, box.scrollTop] : null, fk = gtFocusKey(box);
  box.innerHTML = `<div class="v2f-gt-grid" style="grid-template-columns:${NAMES}px ${c.W}px">
    <div class="v2f-gt-corner" style="height:${c.HH}px"><div class="af2-seg v2f-gt-zoom" role="radiogroup" aria-label="${tr('時間刻度', 'Time scale')}">${[['day', tr('日', 'D'), tr('日', 'Day')], ['week', tr('週', 'W'), tr('週', 'Week')], ['month', tr('月', 'M'), tr('月', 'Month')], ['quarter', tr('季', 'Q'), tr('季', 'Quarter')]].map(([z, t, full]) => `<button type="button" role="radio" data-zoom="${z}" aria-checked="${zoom === z}" aria-label="${full}" data-tip="${full}">${t}</button>`).join('')}</div>${GTL_FITBTN()}</div>
    <div class="v2f-gt-head"><svg width="${c.W}" height="${c.HH}">${c.head}</svg></div>
    <div class="v2f-gt-names">${names}</div>
    <div class="v2f-gt-body"><svg width="${c.W}" height="${c.H}" role="img" aria-label="${tr('甘特圖', 'Gantt chart')}"><defs>${c.defs}</defs>${c.body}</svg></div></div>`;
  if (keep) [box.scrollLeft, box.scrollTop] = keep;
  else { box.dataset.drawn = '1'; box.scrollLeft = 0; }
  gtKeyboard(box, fk);   // SQ21: one Tab stop for the task rows and for the scale; the focus stays where it was
  gtStickyMonths(box);
  if (!box.dataset.stickyMonths) { box.dataset.stickyMonths = '1'; box.addEventListener('scroll', () => gtStickyMonths(box), { passive: true }); }
  GT.geo = { a: c.a, b: c.b, dw: c.dw, X: c.X, inv: c.inv, folds: c.folds };
  gtLongAfter(box, c);   // CR3 (57d): marks for bars outside the view, the empty-state card
}
/* SQ21: the chart is rebuilt on every change, which dropped the focus on the page (Enter on a scale, a fold button or
   fit), and its task rows could not be reached with Tab at all. The task rows are one Tab stop (the selected task, or
   the first): ↑ ↓ pick the row (58), Enter or Space selects it; the scale is one stop with ← → between its choices; after
   a redraw the focus returns to the same control, or to the selected row. */
function gtFocusKey(box) {
  const a = document.activeElement;
  if (!a || !box.contains(a)) return null;
  if (a.closest('.v2f-gt-names .v2f-gt-task')) return 'row';
  for (const k of ['zoom', 'lane', 'fold', 'gtl', 'kd']) if (a.dataset?.[k] !== undefined) return `[data-${k}="${CSS.escape(a.dataset[k])}"]`;
  return null;
}
function gtKeyboard(box, fk) {
  const rows = [...box.querySelectorAll('.v2f-gt-names .v2f-gt-task.row')], cur = rows.find(r => r.classList.contains('sel')) || rows[0];
  for (const r of rows) { r.tabIndex = r === cur ? 0 : -1; r.setAttribute('role', 'button'); r.setAttribute('aria-pressed', String(r.classList.contains('sel'))); }
  for (const b of box.querySelectorAll('.v2f-gt-zoom [role=radio]')) b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
  if (fk) (fk === 'row' ? cur : box.querySelector(fk))?.focus({ preventScroll: true });
}
// a task picked with the mouse (row or bar) takes the keyboard too, its row, so ← → ↑ ↓ act on it whatever had the focus
/* SQ30 (schedule audit 2026-12-13): scrolled to the right, the month (or year) the left edge is in lost the start of its
   label (「年 10 月」) or had none in view. The label of that month now stays at the left edge until the next label pushes
   it away, as in a calendar. */
function gtStickyMonths(box) {
  const svg = box.querySelector('.v2f-gt-head svg');
  if (!svg) return;
  const ts = [...svg.querySelectorAll('text[y="15"]')];
  for (const t of ts) if (!t.dataset.x0) t.dataset.x0 = t.getAttribute('x');
  ts.sort((p, q) => p.dataset.x0 - q.dataset.x0);
  const L = box.scrollLeft + 4;
  ts.forEach((t, i) => {
    const x0 = +t.dataset.x0, next = ts[i + 1] ? +ts[i + 1].dataset.x0 : Infinity;
    const x = x0 >= L ? x0 : Math.max(x0, Math.min(L, next - t.getComputedTextLength() - 12));
    if (+t.getAttribute('x') !== x) t.setAttribute('x', x);
  });
}
const gtFocusSel = () => document.querySelector('#view > .v2f-gantt .v2f-gt-names .v2f-gt-task.row.sel')?.focus({ preventScroll: true });
function gtKeys(e) {
  const box = e.currentTarget, row = e.target.closest?.('.v2f-gt-names .v2f-gt-task.row');
  if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); select({ type: 'node', id: row.dataset.id }); gtDraw(); return; }
  const z = e.target.closest?.('.v2f-gt-zoom [role=radio]');
  if (z && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault(); e.stopPropagation();
    const all = [...box.querySelectorAll('.v2f-gt-zoom [role=radio]')], i = all.indexOf(z), next = all[(i + (e.key === 'ArrowLeft' ? all.length - 1 : 1)) % all.length];
    next.click(); box.querySelector(`.v2f-gt-zoom [data-zoom="${next.dataset.zoom}"]`)?.focus({ preventScroll: true });
  }
}
/* SQ22: the Gantt chart had no right-click menu (the timeline has one). A right-click on a bar or a task row selects the
   task and opens the timeline's task menu for it (重新命名, 接續任務, 新增分支, 刪除任務), at the pointer; elsewhere on the
   chart, the canvas menu. The shell builds those menus from a contextmenu event on the task card or the canvas, which
   are under the chart, so the event is passed on to them. */
function gtContextMenu(e) {
  e.stopPropagation();
  if (!e.isTrusted) return;
  e.preventDefault();
  const t = e.target.closest?.('.v2f-gt-task[data-id], g.v2f-gt-task[data-id]'), id = t?.dataset.id;
  const card = id && document.getElementById(id), target = card || document.getElementById('view');
  if (!target) return;
  if (id) { select({ type: 'node', id }); gtDraw(); }
  target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, button: 2, buttons: 2 }));
}
const gtNamesW = box => (box.clientWidth || 900) < 760 ? 150 : 200;   // the task-name column
function gtBox() {
  const view = document.getElementById('view');
  if (!view) return null;
  let box = view.querySelector(':scope > .v2f-gantt');
  if (!box) {
    box = document.createElement('div'); box.className = 'v2f-gantt';
    // the canvas underneath must not pan, zoom or deselect from events meant for the chart
    for (const t of ['pointerdown', 'mousedown', 'dblclick', 'wheel']) box.addEventListener(t, e => e.stopPropagation());
    box.addEventListener('contextmenu', gtContextMenu);
    box.addEventListener('keydown', gtKeys);
    box.addEventListener('click', e => {
      e.stopPropagation();
      const z = e.target.closest('[data-zoom]');
      if (z) { if (gtZoom() !== z.dataset.zoom) { delete box.dataset.drawn; window.afGanttSettings({ zoom: z.dataset.zoom }); gtDraw(); } return; }
      const f = e.target.closest('[data-fold]');
      if (f) { gtToggleFold(+f.dataset.fold); return; }   // GT7: open or close a folded period
      const lane = e.target.closest('[data-lane]');
      if (lane) { gtToggleLane(+lane.dataset.lane); return; }   // GT8: fold or open a branch
      const t = e.target.closest('.v2f-gt-task');
      select(t ? { type: 'node', id: t.dataset.id } : null);
      gtDraw();
      if (t) gtFocusSel();
    });
    view.append(box);
  }
  return box;
}
// 「時間軸｜甘特」 after the explorer toggle; only on a schedule
function gtSeg() {
  const bar = document.querySelector('.af2-cmdbar');
  if (!bar) return;
  let seg = bar.querySelector('.v2f-viewseg');
  if (!seg) {
    const after = bar.querySelector('[data-cmd="explorer"]');
    if (!after) return;
    seg = document.createElement('div'); seg.className = 'af2-seg v2f-viewseg'; seg.setAttribute('role', 'radiogroup');
    seg.innerHTML = '<button type="button" role="radio" data-view="timeline"></button><button type="button" role="radio" data-view="gantt"></button><button type="button" role="radio" data-view="events"></button>';   // KD4: 事件 (59i)
    seg.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) gtSetView(b.dataset.view); });
    after.after(seg);
  }
  // not on the start screen (GT4 has its own 起始檢視 there)
  const sched = typeof isSchedule === 'function' && isSchedule() && !document.querySelector('#startScreen:not([hidden])'), view = sched ? window.afScheduleView?.() : null;
  if (seg.hidden !== !sched) seg.hidden = !sched;
  const label = tr('檢視', 'View'); if (seg.getAttribute('aria-label') !== label) seg.setAttribute('aria-label', label);
  for (const b of seg.children) {
    const t = b.dataset.view === 'gantt' ? tr('甘特', 'Gantt') : b.dataset.view === 'events' ? tr('事件', 'Events') : tr('時間軸', 'Timeline'), on = String(view === b.dataset.view);
    if (b.textContent !== t) b.textContent = t;
    if (b.getAttribute('aria-checked') !== on) b.setAttribute('aria-checked', on);
    const tip = b.dataset.view === 'gantt' ? tr('甘特：每個任務一列，色條長度是工期', 'Gantt: one row per task, bar length is the duration') : b.dataset.view === 'events' ? tr('事件：關鍵日期依案子或類別分列，可切換成清單', 'Events: key dates by project or category, or as a list') : tr('時間軸：任務沿時間軸排列', 'Timeline: tasks along a time axis');
    if (b.dataset.tip !== tip) b.dataset.tip = tip;
  }
}
function gtSetView(v) {
  if (window.afScheduleView?.() === v) return;
  window.afScheduleView(v);
  const box = gtBox(); if (box) delete box.dataset.drawn;
  gtDraw();
  if (v === 'timeline') try { fit(); } catch (e) {}
}
{
  const css = document.createElement('style');
  css.textContent = `.af2-cmdbar .v2f-viewseg[hidden],.v2f-gantt{display:none!important}
.af2-cmdbar .v2f-viewseg{margin:0 6px;flex:none}
html[data-af-gantt] #view>.v2f-gantt{display:block!important;position:absolute;inset:0;z-index:6;overflow:auto;background:#fff;font-size:13px;color:#14202C}
html[data-af-gantt] .af2-cmdbar :is([data-cmd="auto"],[data-cmd="snap"],[data-cmd="text"],.v2f-datescale),html[data-af-gantt] #view>.zoomtools,html[data-af-gantt] #af2-layer .af2-selbar{display:none!important}
.v2f-gt-grid{display:grid;min-width:100%;width:max-content;padding-bottom:56px}
.v2f-gt-corner{position:sticky;top:0;left:0;z-index:3;background:#fff;border-right:1px solid #DCE3EC;border-bottom:1px solid #DCE3EC;display:flex;align-items:center;padding:0 10px}
.v2f-gt-head{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid #DCE3EC}
.v2f-gt-names{position:sticky;left:0;z-index:2;background:#fff;border-right:1px solid #DCE3EC}
.v2f-gt-names .grp{display:flex;align-items:center;gap:6px;padding:0 12px;background:#EEF2F7;color:#4F6175;font-size:12px;font-weight:600;white-space:nowrap}
.v2f-gt-names .grp span{overflow:hidden;text-overflow:ellipsis}.v2f-gt-names .grp.kd{background:#F7F4EE}.v2f-gt-names .grp b{width:10px;height:10px;border-radius:2px;flex:none}
.v2f-gt-names .row{display:flex;align-items:center;gap:8px;padding:0 12px;border-bottom:1px solid #EEF1F5;cursor:pointer;white-space:nowrap}
.v2f-gt-names .row span{overflow:hidden;text-overflow:ellipsis}
.v2f-gt-names .row i{width:8px;height:8px;border-radius:50%;flex:none}
.v2f-gt-names .row:hover{background:#F3F6FA}.v2f-gt-names .row.sel{background:#E3ECF6;font-weight:600}
.v2f-gt-head text{font-size:12px;fill:#607386}.v2f-gt-head text.m{font-weight:600;fill:#14202C}.v2f-gt-body text.today{fill:${GT_COL.today};font-weight:600;paint-order:stroke;stroke:#fff;stroke-width:4px}
.v2f-gt-body svg{display:block}.v2f-gt-body g.v2f-gt-task{cursor:pointer}
.v2f-gt-body text{font-size:12px}.v2f-gt-body text.lab{fill:#14202C;font-weight:500}.v2f-gt-body text.in{fill:#fff;font-weight:600}.v2f-gt-body text.unset{fill:#607386;font-style:italic}
.v2f-gantt .v2f-gt-zoom button{min-width:0!important;padding:0 7px!important;white-space:nowrap}
.v2f-gantt .v2f-gt-corner{padding:0 6px}`;
  document.head.append(css);
}
{
  const queue = () => { if (!GT.q) GT.q = requestAnimationFrame(() => { GT.q = 0; gtDraw(); }); };
  let world = null;
  const watchWorld = new MutationObserver(queue);
  // the engine redraws #world on every edit, undo and selection; the shell rebuilds the toolbar
  new MutationObserver(() => {
    const w = document.getElementById('world');
    if (w && w !== world) { world = w; watchWorld.disconnect(); watchWorld.observe(w, { childList: true, subtree: true, attributes: true, characterData: true }); }
    if (!document.querySelector('.af2-cmdbar .v2f-viewseg') || !!gtActive() !== ('afGantt' in document.documentElement.dataset)) queue();
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('af-schedule-view', queue);
  document.addEventListener('af-gantt-settings', queue);   // GT6–GT8: scale and folds
  queue();
}
window.afGantt = {
  active: gtActive,
  rows: () => gtRows().map(g => ({ lane: g.lane, name: g.name, color: g.color, tasks: g.tasks.map(n => ({ id: n.id, title: n.title, span: gtSpan(n) })) })),
  zoom(z) { if (z === undefined) return gtZoom(); if (!GT_DW[z]) throw Error('unknown zoom: ' + z); const b = gtBox(); if (b) delete b.dataset.drawn; window.afGanttSettings({ zoom: z }); gtDraw(); return z; },
  setView: gtSetView,
  draw: gtDraw,
};
