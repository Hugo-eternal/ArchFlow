/**
 * @patch GT8
 * @title 甘特分支收折：分支的分組標題列 ▾／▸ 收起整條分支，只剩一列摘要色條（最早開始到最晚結束、任務數與天數）；連到收起分支的箭頭接在摘要列；選取收起分支內的任務時自動展開；存在甘特設定，匯出一致
 * @layer shell
 * @anchor editor #view
 */
/* GT8 (2026-12-09, user chose E). A long plan with several branches gets tall; a branch that is done, or far ahead, can
 * be folded into one row. The ▾ / ▸ button on a branch header (not the main line) folds and opens it; clicking the
 * summary row opens it too. The summary bar runs from the branch's earliest start to its latest end, with the number
 * of tasks and days; it is outlined red when a task in it has a date conflict, amber when one is overdue. Arrows from
 * or to its tasks end on the summary row; arrows inside it are not drawn. Selecting one of its tasks (task list, ↑ ↓)
 * opens the branch. Which branches are folded is a Gantt setting (GT6: designs[].gantt.collapsed, not an undo step);
 * export shows the same rows, with 「（已收起）」 after the branch name. */
function gtToggleLane(lane) {
  const st = window.afGanttSettings?.();
  if (!st || !(lane > 0)) return;
  const set = new Set(st.collapsed);
  if (set.has(lane)) set.delete(lane); else set.add(lane);
  window.afGanttSettings({ collapsed: [...set] });
  gtDraw();
}
function gtLaneHead(r, GH) {
  if (!(r.g.lane > 0)) return `<div class="grp" style="height:${GH}px"><span>${gtEsc(r.g.name)}</span></div>`;
  const label = r.closed ? tr('展開 ', 'Open ') + r.g.name : tr('收起 ', 'Fold ') + r.g.name;
  return `<div class="grp" style="height:${GH}px" title="${gtEsc(r.g.name)}"><button type="button" class="v2f-gt-lanebtn" data-lane="${r.g.lane}" aria-expanded="${!r.closed}" aria-label="${gtEsc(label)}" title="${gtEsc(label)}">${r.closed ? '▸' : '▾'}</button><b style="background:${safeCssColor(r.g.color, GT_LANE)}"></b><span>${gtEsc(r.g.name)}</span></div>`;
}
function gtLaneSummaryName(r, RH) {
  return `<div class="row sum" data-lane="${r.sum.lane}" style="height:${RH}px;box-shadow:inset 3px 0 0 ${safeCssColor(r.sum.color, GT_LANE)}" title="${gtEsc(tr('點一下展開', 'Click to open'))}"><span>${gtEsc(tr(r.sum.tasks.length + ' 個任務（已收起）', r.sum.tasks.length + ' tasks (folded)'))}</span></div>`;
}
function gtSummaryBar(g, y, RH, X, dw, issuesOf) {
  const spans = g.tasks.map(gtSpan).filter(Boolean), cy = y + RH / 2;
  if (!spans.length) return `<g class="v2f-gt-sum" data-lane="${g.lane}" style="cursor:pointer"><text x="8" y="${cy + 4}" ${GT_TXT.unset}>${tr('未設日期', 'No dates')}</text></g>`;
  const s = Math.min(...spans.map(p => p[0])), e = Math.max(...spans.map(p => p[1])), x0 = X(s), x1 = X(e + 1), days = e - s + 1;
  const iss = g.tasks.flatMap(issuesOf), out = iss.some(i => i.kind === 'conflict') ? GT_COL.bad : iss.length ? GT_COL.late : null;
  const tip = gtEsc([g.name + tr('：', ': ') + g.tasks.map(n => n.title).join('、'), ...iss.map(i => i.text)].join('\n'));
  return `<g class="v2f-gt-sum" data-lane="${g.lane}" style="cursor:pointer"><rect x="${x0}" y="${cy - 6}" width="${Math.max(2, x1 - x0)}" height="10" rx="2" fill="#4F6175" stroke="${out || 'none'}" stroke-width="${out ? 2 : 0}"/>`
    + `<rect x="${x0}" y="${cy - 6}" width="4" height="10" rx="1" fill="${gtEsc(g.color || GT_LANE)}"/>`
    + `<path d="M${x0} ${cy + 4}l0 5l6 -5zM${x1} ${cy + 4}l0 5l-6 -5z" fill="#4F6175"/>`
    + `<text x="${x1 + 8}" y="${cy + 4}" ${GT_TXT.lab}>${gtEsc(tr(g.tasks.length + ' 個任務 · ' + days + ' 天', g.tasks.length + ' tasks · ' + days + (days === 1 ? ' day' : ' days')))}</text><title>${tip}</title></g>`;
}
{
  const css = document.createElement('style');
  css.textContent = `.v2f-gt-names .grp .v2f-gt-lanebtn{border:0;background:none;cursor:pointer;width:22px;height:22px;margin:0 -2px 0 -6px;border-radius:4px;color:#4F6175;font-size:12px;line-height:1;padding:0}
.v2f-gt-names .grp .v2f-gt-lanebtn:hover{background:#DCE3EC}
.v2f-gt-names .grp .v2f-gt-lanebtn:focus-visible{outline:2px solid #1E4A73;outline-offset:1px}
.v2f-gt-names .row.sum{color:#4F6175;font-style:italic;cursor:pointer}`;
  document.head.append(css);
}
// SQ6: folded branches are kept by lane number, and deleting a task renumbers the lanes (a folded branch could open and
// another one fold). Before a task is deleted (engine afStreamHandOver) the folded lanes are noted by
// their first task; once the delete is drawn they are folded again under their new numbers.
document.addEventListener('af:stream-head', ev => {
  const st = window.afGanttSettings?.();
  if (!st || !st.collapsed.length) return;
  const { from, to } = ev.detail || {}, headOf = lane => model.nodes.filter(x => (x.graphLane || 0) === lane).sort((a, b) => (a.graphDepth || 0) - (b.graphDepth || 0))[0]?.id;
  const heads = st.collapsed.map(headOf).map(id => from && id === from ? to : id).filter(Boolean);
  queueMicrotask(() => {
    const lanes = [...new Set(heads.map(id => model.nodes.find(x => x.id === id)?.graphLane).filter(l => l > 0))];
    window.afGanttSettings({ collapsed: lanes });
    if (window.afScheduleView?.() === 'gantt') gtDraw();
  });
});
window.afGanttLanes = { toggle: gtToggleLane };
