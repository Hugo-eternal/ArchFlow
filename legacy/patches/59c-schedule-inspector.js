/**
 * @patch SD1
 * @title 專案時程的任務屬性整理：順序改為名稱→進度（狀態、類型）→時間→任務說明→前後關係，位置與對齊、刪除在底；狀態／類型／工期的標籤改到上方；第一區不再重複「任務」標題；換選另一個任務時面板回到頂端
 * @layer shell
 * @anchor selected #inspector
 * @anchor task #inspector > .af2-arranged-mark
 * @anchor task #inspector > .af2-tsec.is-task
 * @anchor task #inspector > .af2-tsec.is-time
 * @anchor task #inspector > .af2-tsec.is-progress
 */
/* SD1 (時程設計評審 2026-12-10, user: 先做屬性面板整理). The shell (no source) groups the engine's task fields into
 * sections (fy in the bundle): 任務 (name, notes) → 時間 → 進度 → 前後關係 → 位置與對齊 → 刪除. The field changed most
 * often, 狀態, was the third section and below the first screen at 1280 × 720; the panel header already says 任務, and
 * the 進度 rows had their labels on the left while every other field has it on top.
 * After the shell has arranged the panel (its mark .af2-arranged-mark is in place) this moves the sections, once per
 * arrangement: the name alone first, without the repeated 任務 title; then 進度; then 時間; then 任務說明 in a section of
 * its own; then 前後關係 and the rest as before. The duration's text is wrapped so it can sit on top like the dates'.
 * Selecting another task scrolls the panel back to the top; edits to the same task keep the scroll.
 * The time-type segment's look (light like 狀態 and 類型) and the type sizes are in the shell CSS (L5154–5167) and
 * the engine CSS (L2799–2816) themselves. */
let sdLast = null;
function sdArrange() {
  const insp = document.getElementById('inspector');
  if (!insp?.classList.contains('af2-task-insp') || !insp.querySelector(':scope > .af2-arranged-mark')) return;
  const task = insp.querySelector(':scope > .af2-tsec.is-task');
  if (!task || task.dataset.sd1) return;
  task.dataset.sd1 = '1';
  const time = insp.querySelector(':scope > .af2-tsec.is-time'), prog = insp.querySelector(':scope > .af2-tsec.is-progress');
  task.querySelector(':scope > .af2-tsec-title')?.setAttribute('hidden', '');
  const labels = [...task.querySelectorAll(':scope > label')], notes = labels.find(l => /^(任務說明|Task notes)/.test(l.textContent.trim()));
  let after = task;
  if (prog) { after.after(prog); after = prog; }
  if (time) { after.after(time); after = time; }
  if (notes) {
    const sec = document.createElement('section');
    sec.className = 'af2-tsec is-notes';
    sec.append(notes);
    after.after(sec);
  }
  // the duration's own words on top, like 開始日期 / 結束日期
  const dur = time?.querySelector('.af2-dur');
  const text = dur && [...dur.childNodes].find(c => c.nodeType === 3 && c.textContent.trim());
  if (text) { const s = document.createElement('span'); s.className = 'v2f-tlab'; s.textContent = text.textContent.trim(); text.replaceWith(s); }
  // another task: back to the top of the panel
  const id = selection?.type === 'node' ? selection.id : null;
  if (id !== sdLast) {
    sdLast = id;
    for (let el = insp; el && el !== document.body; el = el.parentElement) if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = 0;
  }
}
{
  const css = document.createElement('style');
  css.textContent = `#inspector.af2-task-insp .af15-row{grid-template-columns:minmax(0,1fr);gap:6px}
#inspector.af2-task-insp .af2-dur{grid-template-columns:72px auto!important;justify-content:start;row-gap:6px!important}
#inspector.af2-task-insp .af2-dur>.v2f-tlab{grid-column:1/-1;font:500 12px var(--af-ui);color:var(--af-muted)}
#inspector.af2-task-insp .af2-dur input{width:72px!important}
#inspector.af2-task-insp .af2-dur>.af2-unit{align-self:center}
#inspector.af2-task-insp .af2-tseg button{display:inline-flex!important;align-items:center!important;justify-content:center!important;text-align:center!important}`;
  document.head.append(css);
}
{
  let watched = null;
  const mo = new MutationObserver(sdArrange);
  const hook = () => { const i = document.getElementById('inspector'); if (i && i !== watched) { watched = i; mo.disconnect(); mo.observe(i, { childList: true }); sdArrange(); } };
  new MutationObserver(hook).observe(document.body, { childList: true, subtree: true });
  hook();
}
window.afScheduleInspector = { order: () => [...(document.getElementById('inspector')?.querySelectorAll(':scope > .af2-tsec, :scope > .af2-tfold, :scope > .af2-tdanger') || [])].map(s => s.className.replace(/^af2-t\w+\s*/, '').trim() || s.className) };
