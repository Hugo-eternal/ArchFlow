/**
 * @patch SQ26
 * @title 專案時程：快速鍵清單只列時程有效的鍵並補上時程的鍵；右鍵選單不列「格線與對齊」；G、P、Ctrl＋A／C／X／V／D 在時程會說明而不是沒反應
 * @layer shell
 * @anchor keys [role=dialog].af2-keys .af2-keys-grid section dl
 * @anchor menu [role=menu].af2-ctx
 */
/* SQ26 (schedule audit 2026-12-13): in a schedule the canvas menu offered 「格線與對齊 G」, which does nothing there; G, P and
   Ctrl+A / C / X / V / D did nothing and said nothing (Ctrl+D opened the browser's bookmark dialog); and the shortcut
   sheet (?) listed those keys while leaving out the schedule's own: K, the Gantt and event-board arrows.
   - the sheet, opened in a schedule, hides the block-only rows and the 多選與移動 section, and the 專案時程 section lists
     the schedule's keys;
   - the canvas menu in a schedule hides 格線與對齊;
   - those keys in a schedule say what to use instead (Ctrl+C / X with text selected on the page still copies it). */
const schedOn = () => typeof isSchedule === 'function' && isSchedule();
const SCHED_HIDE_ROWS = new Set(['CtrlC', 'CtrlX', 'CtrlV', 'CtrlD', 'CtrlA', 'Alt拖曳', 'Altdrag', 'P', 'G', 'ShiftV', 'F2']);
function fillScheduleSheet(sheet) {
  if (!schedOn() || sheet.dataset.v2fSchedKeys) return;
  const grid = sheet.querySelector('.af2-keys-grid');
  if (!grid) return;
  sheet.dataset.v2fSchedKeys = '1';
  const secs = [...grid.querySelectorAll('section')], title = s => s.querySelector('h3')?.textContent.trim() || '';
  const general = secs.filter(s => /^(一般|General|單鍵操作|Single keys|畫布|Canvas)$/.test(title(s)));
  for (const s of general) for (const r of s.querySelectorAll('.af2-keys-row')) if (SCHED_HIDE_ROWS.has(r.querySelector('dt')?.textContent.replace(/\s+/g, ''))) r.hidden = true;
  for (const s of secs) if (/^(多選與移動|Multiple blocks)$/.test(title(s))) s.hidden = true;
  const own = secs.find(s => /^(專案時程|Project schedule)$/.test(title(s)))?.querySelector('dl');
  if (!own) return;
  own.append(
    keyRow(['K'], tr('新增關鍵日期（甘特、事件）', 'Add a key date (Gantt, events)')),
    keyRow(['B'], tr('從選取的任務新增分支', 'Add a branch from the selected task')),
    keyRow(['←', '→'], tr('甘特：移動選取的任務一天（Shift：改結束日）', 'Gantt: move the selected task a day (Shift: its end)')),
    keyRow(['↑', '↓'], tr('甘特：選取上一個／下一個任務', 'Gantt: select the task above / below')),
    keyRow(['←', '→'], tr('事件：移動選取的事件一天（Shift：一週）', 'Events: move the selected date a day (Shift: a week)')),
    keyRow(['A'], tr('事件檢視：新增事件', 'Event view: add a date')));
}
function scheduleMenu(menu) {
  if (!schedOn() || menu.dataset.v2fSched) return;
  menu.dataset.v2fSched = '1';
  for (const it of menu.querySelectorAll('[role=menuitem]')) if (/^(格線與對齊|Grid)/.test(it.querySelector('.af2-menu-label')?.textContent.trim() || it.textContent.trim())) it.classList.add('v2f-ctx-hidden');
}
new MutationObserver(() => {
  const s = document.querySelector('[role=dialog].af2-keys'); if (s) fillScheduleSheet(s);
  const m = document.querySelector('[role=menu].af2-ctx'); if (m) scheduleMenu(m);
}).observe(document.body, { childList: true, subtree: true });
window.addEventListener('keydown', e => {
  if (!schedOn() || e.altKey || editingText(e) || document.querySelector('dialog[open], [role=dialog]:not([hidden]):not(.af2-keys)')) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && !e.shiftKey && ['c', 'x', 'v', 'd', 'a'].includes(k)) {
    e.preventDefault(); e.stopImmediatePropagation();
    notify(tr('專案時程的任務不能複製、貼上或全選；新增請用「接續任務」（Tab）或「新增分支」（B）。', 'Schedule tasks cannot be copied, pasted or all selected; add one with Continue (Tab) or Branch (B).'));
  } else if (!mod && !e.shiftKey && (k === 'g' || k === 'p')) {
    e.preventDefault(); e.stopImmediatePropagation();
    notify(tr('專案時程沒有格線與整理預覽；排列任務請用工具列的「自動調整」。', 'A schedule has no grid or tidy preview; use Auto layout on the toolbar to arrange the tasks.'));
  }
}, true);
window.afScheduleKeys = { fill: fillScheduleSheet, menu: scheduleMenu };
