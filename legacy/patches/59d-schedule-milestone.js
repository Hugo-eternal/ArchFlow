/**
 * @patch SD2
 * @title 專案時程的里程碑只有一種：類型「一般任務｜◆ 里程碑（單日）」放在時間區最前面，取代「未設定／截止日期／日期區間」；里程碑只有一個日期；有日期區間的任務可勾「結束日為里程碑 ◆」
 * @layer shell
 * @anchor selected #inspector
 */
/* SD2 (時程設計評審 2026-12-10). 截止日期 (a time type) and ◆ 里程碑 (a flag) were two ways to say one thing, and
 * could be set against each other; the overview listed only the flag. The engine now has one kind (L3420 isMs /
 * setKind): ◆ 里程碑（單日） is the deadline time type with one date, 里程碑日期 (L741); a dated task may end in a
 * milestone (its checkbox, L3424); a deadline task from an older file counts as a milestone. Nothing is converted
 * when a file opens: the data keeps its fields until the type is changed.
 * In the panel 類型 now decides the dates, so after the shell (and SD1, 59c) has arranged it, 類型 moves to the top of
 * 時間, the old 未設定 / 截止日期 / 日期區間 segment is hidden (a task without dates keeps the 「＋ 設定日期區間」
 * button), and the milestone date and 「結束日為里程碑」 sit with the dates. */
function sdMilestone() {
  const insp = document.getElementById('inspector');
  if (!insp?.classList.contains('af2-task-insp') || !insp.querySelector(':scope > .af2-tsec.is-notes, :scope > .af2-tsec.is-task[data-sd1]')) return;
  const time = insp.querySelector(':scope > .af2-tsec.is-time'), prog = insp.querySelector(':scope > .af2-tsec.is-progress');
  if (!time || !prog || time.dataset.sd2) return;
  time.dataset.sd2 = '1';
  const typeRow = [...prog.querySelectorAll('.af15-row')].find(r => r.querySelector('[aria-label="任務類型"],[aria-label="Task type"]'));
  const msDate = [...insp.querySelectorAll(':scope > label')].find(l => /^(里程碑日期|Milestone date)/.test(l.textContent.trim()));
  const endMs = prog.querySelector('.af16-endms');
  let at = time.querySelector(':scope > .af2-tsec-title');
  for (const x of [typeRow, msDate]) if (x) { if (at) at.after(x); else time.prepend(x); at = x; }
  if (endMs) (time.querySelector(':scope > .af2-dur') || time.querySelector(':scope > .af2-tgrid') || at).after(endMs);
}
{
  const css = document.createElement('style');
  css.textContent = `#inspector.af2-task-insp .af2-time-label{display:none!important}
#inspector.af2-task-insp .is-time .af15-seg button{width:auto!important;margin:0!important;min-height:0!important;display:inline-flex!important;align-items:center!important;justify-content:center!important}
#inspector.af2-task-insp .af16-endms{display:flex;align-items:center;gap:8px;font:500 13px var(--af-ui);color:var(--af-text,#1C2733);cursor:pointer}
#inspector.af2-task-insp .af16-endms input{width:16px;height:16px;margin:0;accent-color:var(--af-trace,#2B5C8A)}`;
  document.head.append(css);
}
{
  let watched = null;
  const mo = new MutationObserver(sdMilestone);
  const hook = () => { const i = document.getElementById('inspector'); if (i && i !== watched) { watched = i; mo.disconnect(); mo.observe(i, { childList: true }); sdMilestone(); } };
  new MutationObserver(hook).observe(document.body, { childList: true, subtree: true });
  hook();
}
