/**
 * @patch CR3
 * @title 甘特長計畫：「適合畫面」（F、刻度旁的 ⛶、命令面板）自動挑放得下全部任務的刻度；畫面外的色條在可見範圍邊緣顯示「→ 日期」「← 日期」（點一下捲過去）；進甘特時收起左欄、回時間軸再打開；沒有任務時顯示空白狀態卡；格線鋪滿；底層時間軸設 inert
 * @layer shell
 * @anchor editor #fit
 * @anchor editor .af2-cmdbar [data-cmd="explorer"]
 * @anchor editor #view
 */
/* CR3 (新功能評審 P1, 2026-12-09). A plan of months did not read well in the Gantt view:
 *  - 適合畫面 picks the most detailed scale — day, week, month, quarter — whose chart fits the visible width, and
 *    scrolls back to the start. It is F, a ⛶ button next to the scale (the zoom controls with the other ⛶, DS3, are
 *    hidden in the Gantt view), and the hidden V1 #fit that the command palette and the context menu click;
 *  - a bar that lies wholly right or left of what is visible leaves a small 「→ 12/14」 / 「← 10/23」 at that edge of its
 *    row (start date to the right, end date to the left); pressing it scrolls the bar into view;
 *  - the task list on the left (專案內容) repeats the chart's own name column, so it is closed when the Gantt view comes
 *    on and opened again when it goes back to the timeline — only if it was this patch that closed it;
 *  - a schedule without tasks shows a card saying what to do, with 新增起點 and 回到時間軸;
 *  - the grid fills the width (gtChart minW, 57);
 *  - the timeline underneath the chart is inert: Tab and screen readers no longer reach cards hidden behind the chart.
 *    Only the inert this patch set is taken off again. */
const GTL = { on: false, explorer: false, q: 0 };
const GTL_ZOOMS = ['day', 'week', 'month', 'quarter'];
const GTL_FITBTN = () => `<button type="button" class="v2f-gt-fit" data-gtl="fit" aria-label="${tr('適合畫面（F）', 'Fit to screen (F)')}" title="${tr('適合畫面（F）：挑放得下全部任務的刻度', 'Fit to screen (F): the scale that shows every task')}"><svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="14" height="14"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/></svg></button>`;
const GTL_NAME = { day: ['日', 'day'], week: ['週', 'week'], month: ['月', 'month'], quarter: ['季', 'quarter'] };
// the Gantt view came on or went off (called from gtDraw on every draw; acts only on a change, and keeps the inert set)
function gtLongMode(on) {
  const view = document.getElementById('view');
  if (view) for (const el of view.children) {
    if (el.classList.contains('v2f-gantt')) continue;
    if (on && !el.inert) { el.inert = true; el.dataset.v2fInert = '1'; }
    else if (!on && el.dataset.v2fInert) { el.inert = false; delete el.dataset.v2fInert; }
  }
  if (on === GTL.on) return;
  GTL.on = on;
  const ex = document.querySelector('.af2-cmdbar [data-cmd="explorer"]');
  if (on) { GTL.explorer = false; if (ex?.getAttribute('aria-pressed') === 'true') { ex.click(); GTL.explorer = true; } }
  else if (GTL.explorer) { GTL.explorer = false; if (ex?.getAttribute('aria-pressed') === 'false') ex.click(); }
}
// 適合畫面 in the Gantt view: the most detailed scale that shows every task without scrolling sideways
function gtFitZoom() {
  const box = gtBox();
  if (!box || !gtActive()) return null;
  const room = (box.clientWidth || 900) - gtNamesW(box) - 8, st = window.afGanttSettings?.();
  const fits = GTL_ZOOMS.find(z => gtChart({ zoom: z, fold: st?.fold, collapsed: st?.collapsed }).W <= room), z = fits || 'quarter';
  delete box.dataset.drawn;
  window.afGanttSettings({ zoom: z });
  gtDraw();
  const name = tr(GTL_NAME[z][0], GTL_NAME[z][1]);
  // SQ10: only the width is fitted; when the rows are taller than the view, say that the rest is further down
  const last = box.querySelector('.v2f-gt-names')?.lastElementChild, tall = !!last && last.getBoundingClientRect().bottom - box.getBoundingClientRect().top + box.scrollTop > box.clientHeight + 1;
  try { notify(fits ? (tall ? tr('適合畫面：刻度改為「' + name + '」，日期都在畫面寬度內；任務較多，請往下捲動看其餘的列。', 'Fit: the scale is now ' + name + '; all dates fit the width. Scroll down for the remaining rows.') : tr('適合畫面：刻度改為「' + name + '」，全部任務都在畫面內。', 'Fit: the scale is now ' + name + '; every task is in view.')) : tr('已改用最寬的「季」刻度，仍需左右捲動。', 'Now at the widest scale (quarter); the chart still scrolls sideways.')); } catch (e) { /* no status line */ }
  return z;
}
// after each draw: the marks for bars outside the view, or the card of an empty schedule
function gtLongAfter(box, c) {
  GTL.c = c;
  if (!box.dataset.cr3) {
    box.dataset.cr3 = '1';
    box.addEventListener('scroll', () => { if (!GTL.q) GTL.q = requestAnimationFrame(() => { GTL.q = 0; gtOffMarks(box); }); }, { passive: true });
    box.addEventListener('click', e => {
      const go = e.target.closest('.v2f-gt-off');
      if (go) { e.stopPropagation(); box.scrollTo({ left: Math.max(0, +go.dataset.go - 80), behavior: 'smooth' }); return; }
      const act = e.target.closest('[data-gtl]');
      if (!act) return;
      e.stopPropagation();
      if (act.dataset.gtl === 'fit') gtFitZoom();
      else if (act.dataset.gtl === 'add') document.getElementById('add')?.click();
      else window.afScheduleView?.('timeline');
    }, true);
  }
  gtOffMarks(box);
  const body = box.querySelector('.v2f-gt-body');
  if (body && !model.nodes.length) {
    const card = document.createElement('div');
    card.className = 'v2f-gt-empty';
    card.style.left = Math.max(180, (box.clientWidth - gtNamesW(box)) / 2) + 'px';
    card.innerHTML = `<strong>${tr('甘特圖還沒有任務', 'No tasks in the Gantt chart yet')}</strong>`
      + `<p>${tr('先新增起點任務；在它那一列點一下或拖曳就能設定日期，每個任務是一條色條。', 'Add a start task first; press or drag on its row to set the dates. Each task is one bar.')}</p>`
      + `<div><button type="button" class="af2-tool is-primary" data-gtl="add">${tr('＋ 新增起點', '+ Add a start')}</button><button type="button" class="af2-tool" data-gtl="timeline">${tr('回到時間軸', 'Back to the timeline')}</button></div>`;
    body.append(card);
  }
}
function gtOffMarks(box) {
  const c = GTL.c, body = box.querySelector('.v2f-gt-body');
  if (!c || !body) return;
  let layer = body.querySelector(':scope > .v2f-gt-offs');
  if (!layer) { layer = document.createElement('div'); layer.className = 'v2f-gt-offs'; body.append(layer); }
  const x0 = box.scrollLeft, x1 = x0 + box.clientWidth - gtNamesW(box);
  let html = '';
  for (const r of c.layout) {
    const sp = r.n && gtSpan(r.n);
    if (!sp) continue;
    const s = c.X(sp[0]), e = c.X(sp[1] + 1), y = r.y + c.RH / 2, t = gtEsc(r.n.title || tr('未命名任務', 'Untitled task'));
    if (s >= x1 - 6) html += `<button type="button" class="v2f-gt-off r" data-go="${s}" style="left:${x1 - 8}px;top:${y}px" aria-label="${tr('捲到「' + t + '」', 'Scroll to &quot;' + t + '&quot;')}">→ ${gtYMD(sp[0])}</button>`;
    else if (e <= x0 + 6) html += `<button type="button" class="v2f-gt-off" data-go="${s}" style="left:${x0 + 8}px;top:${y}px" aria-label="${tr('捲到「' + t + '」', 'Scroll to &quot;' + t + '&quot;')}">← ${gtYMD(sp[1])}</button>`;
  }
  layer.innerHTML = html;
}
window.addEventListener('keydown', e => {
  if ((e.key !== 'f' && e.key !== 'F') || e.ctrlKey || e.metaKey || e.altKey || !gtActive() || editingText(e)) return;
  if (document.querySelector('[role=dialog]:not([hidden]), dialog[open]')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  gtFitZoom();
}, true);
// the command palette and the context menu run 適合畫面 through the hidden V1 #fit
window.addEventListener('click', e => {
  if (e.target.id !== 'fit' || !gtActive()) return;
  e.preventDefault(); e.stopImmediatePropagation();
  gtFitZoom();
}, true);
{
  const css = document.createElement('style');
  css.textContent = `.v2f-gt-body{position:relative}
.v2f-gt-offs{position:absolute;left:0;top:0;width:0;height:0}
.v2f-gt-off{position:absolute;transform:translateY(-50%);white-space:nowrap;font:500 12px/18px inherit;color:#33414F;background:#fff;border:1px solid #C9D3DF;border-radius:9px;padding:0 8px;cursor:pointer;box-shadow:0 1px 2px rgba(20,32,44,.08)}
.v2f-gt-off.r{transform:translate(-100%,-50%)}
/* the app's button:active scale(.97) took the place of the mark's own transform: pressed, the mark jumped off the pointer and the click was lost (seen in the E2E speed work, 2026-12-14) */
.v2f-gt-off:active:not(:disabled){transform:translateY(-50%) scale(.97)}.v2f-gt-off.r:active:not(:disabled){transform:translate(-100%,-50%) scale(.97)}
.v2f-gantt .v2f-gt-fit{flex:none;margin-left:4px;width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #DCE3EC;border-radius:6px;background:#fff;color:#33414F;cursor:pointer;padding:0}
.v2f-gantt .v2f-gt-fit:hover{border-color:#1E4A73;color:#1E4A73}.v2f-gantt .v2f-gt-fit:focus-visible{outline:2px solid #1E4A73;outline-offset:1px}
.v2f-gt-off:hover{border-color:#1E4A73;color:#1E4A73}.v2f-gt-off:focus-visible{outline:2px solid #1E4A73;outline-offset:1px}
.v2f-gt-empty{position:absolute;top:72px;transform:translateX(-50%);width:min(360px,80vw);background:#fff;border:1px solid #DCE3EC;border-radius:10px;padding:18px 20px;box-shadow:0 6px 18px rgba(20,32,44,.08);color:#14202C}
.v2f-gt-empty strong{display:block;font-size:15px;margin-bottom:6px}.v2f-gt-empty p{margin:0 0 14px;font-size:13px;line-height:1.6;color:#4F6175}
.v2f-gt-empty div{display:flex;gap:8px}`;
  document.head.append(css);
}
window.afGanttLong = { fit: gtFitZoom, marks: () => [...document.querySelectorAll('#view > .v2f-gantt .v2f-gt-off')].map(b => b.textContent) };
