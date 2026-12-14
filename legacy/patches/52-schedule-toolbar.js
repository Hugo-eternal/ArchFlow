/**
 * @patch UX17
 * @title 專案時程：工具列多一個「依日期比例」（任務位置依開始日期，21 天的間隔是 7 天的三倍寬；隨專案儲存、可復原）；空白時程的主要按鈕叫「新增任務」；「新增分支」停用時提示要先選取任務
 * @layer shell
 * @anchor editor .af2-cmdbar
 */
/* UX17 (critique 2026-12-08 SC3): the schedule puts every task one step apart, so gaps of 7 天 and 21 天 looked the same
 * and the chart did not read as a Gantt chart. On a blank schedule the toolbar's main button said 接續任務 (continue
 * what?) while the empty state said 新增起點, and 新增分支 was greyed out with no reason.
 * Now 「依日期比例」 next to 自動調整 switches the layout (engine L685: x follows the start date on one scale, a row
 * keeps 260 px between its points) and back; it is saved with the design (model.afDateScale, L675) and undoable. With
 * no tasks the main button reads 新增任務, and the disabled 新增分支 says to select a task first. */
const DATE_SCALE_ICON = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h18"/><path d="M3 9v6"/><path d="M7 10.5v3"/><path d="M15 10.5v3"/><path d="M21 9v6"/></svg>';
const schedTool = cmd => document.querySelector(`.af2-cmdbar .af2-tool[data-cmd="${cmd}"]`);
// show `ours` while `on`, the shell's own value otherwise (kept whenever the shell writes it, e.g. after a language switch)
function schedSwap(el, key, get, set, ours, on) {
  const cur = get(), orig = 'v2fOrig' + key, wrote = 'v2fSet' + key;
  if (cur !== el.dataset[wrote] && el.dataset[orig] !== cur) el.dataset[orig] = cur;   // not what we last wrote: the shell's own value
  const want = on ? ours : el.dataset[orig];
  if (cur !== want) set(want);                                  // only when it changes: the observer below sees our own edits
  if (el.dataset[wrote] !== String(want)) el.dataset[wrote] = want;   // SQ40: unchanged values are not written again (it ran every 0.5 s)
}
function toggleDateScale() {
  if (!isSchedule()) return;
  if (model.afDateScale === true) delete model.afDateScale; else model.afDateScale = true;
  render(); commit(); scheduleToolbar();
  notify(model.afDateScale ? tr('依日期比例：任務位置依開始日期，間隔越長距離越遠（太近的任務會往右推開）。再按一次回到等距。', 'Date scale: tasks sit at their start dates, so longer gaps are wider (tasks too close together are pushed right). Press again for equal spacing.')
    : tr('已改回等距排列。', 'Back to equal spacing.'));
}
function scheduleToolbar() {
  const sched = typeof isSchedule === 'function' && isSchedule(), empty = sched && !model.nodes.length;
  // 依日期比例, after 自動調整
  const auto = schedTool('auto');
  let b = document.querySelector('.af2-cmdbar .v2f-datescale');
  if (auto && !b) {
    b = document.createElement('button'); b.type = 'button'; b.className = 'af2-tool is-toggle v2f-datescale';
    b.innerHTML = DATE_SCALE_ICON + '<span class="lbl"></span>';
    b.addEventListener('click', toggleDateScale);
    auto.after(b);
  }
  if (b) {
    const on = sched && model.afDateScale === true, label = tr('依日期比例', 'Date scale');
    if (b.hidden !== !sched) b.hidden = !sched;
    if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on));
    const sp = b.querySelector('.lbl'); if (sp.textContent !== label) sp.textContent = label;
    const tip = on ? tr('依日期比例（再按一次回到等距）', 'Date scale (press again for equal spacing)') : tr('依日期比例：任務位置依開始日期', 'Date scale: place tasks by start date');
    if (b.dataset.tip !== tip) b.dataset.tip = tip;
  }
  // a blank schedule: the main button adds the first task
  const add = schedTool('add'), lbl = add?.querySelector('.lbl')?.firstChild;
  if (add && lbl) {
    schedSwap(add, 'Label', () => lbl.nodeValue, v => { lbl.nodeValue = v; }, tr('新增任務', 'Add task'), empty);
    schedSwap(add, 'Tip', () => add.dataset.tip, v => { add.dataset.tip = v; }, tr('新增任務（A）', 'Add task (A)'), empty);
  }
  // the disabled 新增分支 says why
  const br = schedTool('branch');
  if (br) schedSwap(br, 'Tip', () => br.dataset.tip, v => { br.dataset.tip = v; }, empty ? tr('新增分支（B）：先新增任務', 'Add branch (B): add a task first') : tr('新增分支（B）：先選取一個任務', 'Add branch (B): select a task first'), sched && br.disabled);
}
{
  const css = document.createElement('style');
  css.textContent = '.af2-cmdbar .v2f-datescale[hidden]{display:none!important}';
  document.head.append(css);
}
{
  let q = 0; const queue = () => { if (!q) q = requestAnimationFrame(() => { q = 0; scheduleToolbar(); }); };
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'class'] });
  queue();
}
window.afScheduleToolbar = { update: scheduleToolbar, toggleDateScale, dateScale: () => model.afDateScale === true };
