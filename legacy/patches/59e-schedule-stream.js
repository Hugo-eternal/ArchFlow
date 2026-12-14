/**
 * @patch SD3
 * @title 工作流成為任務屬性：任務名稱下方「工作流 ● 名稱」可改名（存在該分支第一個任務），分支可選色並套用到後續任務；名稱用在甘特分組、匯出圖例與時間軸起點
 * @layer shell
 * @anchor selected #inspector
 * @anchor task #inspector > .af2-tsec.is-task
 */
/* SD3 (時程設計評審 2026-12-10). A schedule is made of work streams (主線, 韌體, 法規…), but a selected task did not say
 * which one it is on: the colour was in the 外觀 tab (a dropdown of every task and wire) and the name was 「分支 1」, or a
 * caption typed on the canvas. The engine (L3419 streamOf, L3425 the row, L3387 keeps afStream through save and open,
 * L3413 the label on the timeline) now gives every task a 工作流 row: the colour dot and the stream's name, empty with
 * its automatic name as the hint; for a branch, six colours that apply to the branch and the tasks after it (the same
 * setBranchColor as the 外觀 tab). The Gantt chart and its export legend use the name (gtRows, 57).
 * After the shell (and SD1, 59c) has arranged the panel, this puts the row under the task name. */
function sdStream() {
  const insp = document.getElementById('inspector');
  const task = insp?.classList.contains('af2-task-insp') && insp.querySelector(':scope > .af2-tsec.is-task[data-sd1]');
  const row = task && insp.querySelector('.af16-stream');
  if (!row || row.parentElement === task) return;
  task.append(row);
}
{
  const css = document.createElement('style');
  css.textContent = `#inspector .af16-stream{display:grid;gap:6px}
#inspector .af16-stream-in{display:flex;align-items:center;gap:8px}
#inspector .af16-stream-dot{width:12px;height:12px;border-radius:3px;flex:none}
#inspector .af16-stream-in input{flex:1;min-width:0}
#inspector .af16-swatches{display:flex;gap:6px}
#inspector .af16-swatches button{width:24px!important;height:24px!important;min-height:0!important;padding:0!important;margin:0!important;border-radius:6px!important;border:2px solid #fff!important;box-shadow:0 0 0 1px #C9D3DF;cursor:pointer}
#inspector .af16-swatches button[aria-pressed=true]{box-shadow:0 0 0 2px #14202C}
#inspector .af16-swatches button:focus-visible{outline:2px solid var(--af-trace,#2B5C8A);outline-offset:2px}`;
  document.head.append(css);
}
{
  let watched = null;
  const mo = new MutationObserver(sdStream);
  const hook = () => { const i = document.getElementById('inspector'); if (i && i !== watched) { watched = i; mo.disconnect(); mo.observe(i, { childList: true }); sdStream(); } };
  new MutationObserver(hook).observe(document.body, { childList: true, subtree: true });
  hook();
}
