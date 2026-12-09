/**
 * @patch GT4
 * @title 建立專案時程時選擇起始檢視：起始畫面「範本／空白設計」旁加「起始檢視：時間軸｜甘特」（選甘特時預覽改成甘特圖），新增設計對話框加「起始檢視」；建立後就以該檢視開啟，之後隨時切換
 * @layer shell
 * @anchor start .af2-start-form .af2-step > .af2-seg
 * @anchor start .af2-board .af2-board-stage
 */
/* GT4 (2026-12-09, user: 最重要的是使用者可以選擇用甘特圖／時間軸來起始時程規劃，自由切換顯示).
 * Start screen: when 專案時程設計 is the chosen type, 「起始檢視 時間軸｜甘特」 sits next to 範本｜空白設計. The choice is
 * window.afStartScheduleView ('timeline' by default); createWorkspaceProject (engine L554) reads it and the new schedule
 * opens in that view (design state, GT1). With 甘特 chosen, the preview on the right is a small Gantt chart instead of
 * the shell's timeline picture (the shell's picture is hidden with a class, as S5 does for the architecture preview).
 * New-design dialog (engine L538 / L541 / L542 / L552): an 「起始檢視」 select under 設計類型, shown for a schedule.
 * Either way the view is switched any time later with 時間軸｜甘特 on the toolbar (GT2). */
window.afStartScheduleView = 'timeline';
function startViewSync() {
  const start = document.getElementById('startScreen'), seg = document.querySelector('.af2-start-form .af2-step > .af2-seg:not(.v2f-sv-seg)');
  const on = !!seg && !!start && !start.hidden && start.querySelector('[name=projectType]:checked')?.value === 'schedule';
  let box = document.querySelector('.af2-start-form .v2f-startview');
  if (seg && !box) {
    box = document.createElement('div'); box.className = 'v2f-startview';
    box.innerHTML = '<span class="v2f-sv-label"></span><div class="af2-seg v2f-sv-seg" role="radiogroup"><button type="button" role="radio" data-view="timeline"></button><button type="button" role="radio" data-view="gantt"></button></div>';
    box.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) { window.afStartScheduleView = b.dataset.view; startViewSync(); } });
    box.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      window.afStartScheduleView = e.key === 'ArrowRight' ? 'gantt' : 'timeline';
      startViewSync(); box.querySelector(`[data-view="${window.afStartScheduleView}"]`)?.focus();
    });
    seg.after(box);
  }
  if (box) {
    if (box.hidden !== !on) box.hidden = !on;
    const label = tr('起始檢視', 'Start in'), lab = box.querySelector('.v2f-sv-label'), g = box.querySelector('.v2f-sv-seg');
    if (lab.textContent !== label) lab.textContent = label;
    if (g.getAttribute('aria-label') !== label) g.setAttribute('aria-label', label);
    for (const b of g.children) {
      const t = b.dataset.view === 'gantt' ? tr('甘特', 'Gantt') : tr('時間軸', 'Timeline'), sel = b.dataset.view === window.afStartScheduleView;
      if (b.textContent !== t) b.textContent = t;
      if (b.getAttribute('aria-checked') !== String(sel)) b.setAttribute('aria-checked', String(sel));
      if (b.tabIndex !== (sel ? 0 : -1)) b.tabIndex = sel ? 0 : -1;
    }
  }
  // the preview follows the choice
  const stage = document.querySelector('.af2-board .af2-board-stage');
  if (!stage) return;
  const gantt = on && window.afStartScheduleView === 'gantt', mine = stage.querySelector(':scope > svg.v2f-gpv');
  if (stage.classList.contains('v2f-gantt-pv') !== gantt) stage.classList.toggle('v2f-gantt-pv', gantt);
  if (!gantt) { mine?.remove(); return; }
  if (!mine) stage.append(startGanttSvg());
}
// a small Gantt chart in the shell's preview box (same 530 × 360 view box as its own pictures)
function startGanttSvg() {
  const rows = [[tr('需求', 'Requirements'), 0, 2, 'done'], [tr('設計', 'Design'), 2, 3, 'doing'], [tr('開發', 'Development'), 5, 4, 'todo'], [tr('測試', 'Testing'), 9, 2, 'todo']];
  const X0 = 150, WK = 30, Y0 = 92, RH = 46, col = { done: '#2E6E62', doing: '#2B5C8A', todo: '#5F6C77' };
  let s = '';
  for (let w = 0; w <= 12; w += 2) s += `<line x1="${X0 + w * WK}" x2="${X0 + w * WK}" y1="62" y2="${Y0 + RH * 4 + 26}" class="v2f-gpv-grid"/><text x="${X0 + w * WK + 4}" y="54" class="v2f-gpv-wk">${tr('第 ' + (w + 1) + ' 週', 'Wk ' + (w + 1))}</text>`;
  rows.forEach(([t, a, n, st], i) => {
    const y = Y0 + i * RH;
    s += `<text x="24" y="${y + 19}" class="v2f-gpv-name">${t}</text><rect x="${X0 + a * WK}" y="${y + 4}" width="${n * WK}" height="22" rx="4" fill="${col[st]}" fill-opacity="${st === 'todo' ? 0.35 : 1}" class="v2f-gpv-bar" style="--d:${120 + i * 90}ms"/>`;
    if (i) s += `<path d="M${X0 + (rows[i - 1][1] + rows[i - 1][2]) * WK} ${y - RH + 15}h8V${y + 15}h${(a - rows[i - 1][1] - rows[i - 1][2]) * WK - 10}" class="v2f-gpv-link"/>`;
  });
  const my = Y0 + RH * 4 + 15, mx = X0 + 11 * WK + 15;
  s += `<text x="24" y="${my + 4}" class="v2f-gpv-name">${tr('發行', 'Release')}</text><path d="M${mx} ${my - 10}l10 10l-10 10l-10-10z" fill="#9A6A26"/>`
    + `<line x1="${X0 + 4 * WK}" x2="${X0 + 4 * WK}" y1="62" y2="${my + 22}" class="v2f-gpv-today"/><text x="${X0 + 4 * WK + 5}" y="${my + 24}" class="v2f-gpv-tt">${tr('今天', 'Today')}</text>`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 530 360'); svg.setAttribute('class', 'af2-schematic v2f-gpv');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', tr('甘特圖預覽：每個任務一列，色條長度是工期', 'Gantt preview: one row per task, bar length is the duration'));
  svg.innerHTML = s;
  return svg;
}
{
  const css = document.createElement('style');
  css.textContent = `.af2-start-form .v2f-startview{display:inline-flex;align-items:center;gap:8px;margin-left:14px;vertical-align:middle}
.af2-start-form .v2f-startview[hidden]{display:none!important}
.af2-start-form .v2f-sv-label{font-size:13px;color:#5F6C77;white-space:nowrap}
.af2-board-stage.v2f-gantt-pv>svg:not(.v2f-gpv){display:none!important}
svg.v2f-gpv{font-family:var(--af-ui,inherit)}
.v2f-gpv-grid{stroke:#E3E8EF}.v2f-gpv-wk{font-size:10.5px;fill:#74859d}.v2f-gpv-name{font-size:12.5px;font-weight:600;fill:#1C2733}
.v2f-gpv-link{fill:none;stroke:#8C99A6;stroke-width:1.4}.v2f-gpv-today{stroke:#B8321F;stroke-dasharray:3 3}.v2f-gpv-tt{font-size:10.5px;font-weight:600;fill:#B8321F}
.v2f-gpv-bar{transform-box:fill-box;transform-origin:left;animation:v2f-gpv-in .5s ease-out both;animation-delay:var(--d)}
@keyframes v2f-gpv-in{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){.v2f-gpv-bar{animation:none}}`;
  document.head.append(css);
}
{
  let q = 0; const queue = () => { if (!q) q = requestAnimationFrame(() => { q = 0; startViewSync(); }); };
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-checked'] });
  document.addEventListener('change', e => { if (e.target?.name === 'projectType') queue(); }, true);
  queue();
}
window.afStartView = { sync: startViewSync, svg: startGanttSvg };
