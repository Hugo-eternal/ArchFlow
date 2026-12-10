/**
 * @patch SD10
 * @title 時程日期欄位：只接受今年前後 10 年；用鍵盤輸入時按 Enter 或離開欄位才存一次（Esc 還原），從月曆點選立即生效；超出範圍標紅並說明、不存；關鍵日期的「剩 N 天」跟著輸入更新
 * @layer shell
 * @anchor editor #inspector
 */
/* SD10 (使用者 2026-12-10: 輸入日期的時間請限縮，而且鍵盤輸入有點糟糕). A browser date field sends `change` for every
 * part typed: typing 2026 into the year gave 0002, 0020, 0202 and 2026 in turn, each one saved (「已過 38710 天」), and
 * the panel drawn again took the focus away mid-year. Every date field of a schedule (the task panel, the date edited
 * on a card, the key-date panel, the event list) now:
 * - takes dates from 1 January ten years ago to 31 December ten years ahead (min / max, so the calendar stops there too);
 *   a date outside, or an incomplete one, is not saved: the field turns red and says why, then shows the old date again;
 * - while typed into, keeps the change to itself and saves once on Enter or on leaving the field (Esc puts the old date
 *   back); a date picked from the calendar is saved at once, as before;
 * - in the key-date panel, 剩 N 天 follows what is being typed.
 * Dates already outside the window (older files) stay as they are until they are changed. */
const SD_YEARS = 10;
function sdRange() {
  const y = new Date().getFullYear();
  return { min: (y - SD_YEARS) + '-01-01', max: (y + SD_YEARS) + '-12-31' };
}
const sdField = el => el?.tagName === 'INPUT' && el.type === 'date' && typeof isSchedule === 'function' && isSchedule();
function sdCheck(v) {
  const r = sdRange();
  if (!v || scheduleDay(v) === null) return tr('日期不完整', 'The date is incomplete');
  if (v < r.min || v > r.max) return tr('日期需在 ' + r.min.replace(/-/g, '/') + '–' + r.max.replace(/-/g, '/') + ' 之間', 'Use a date from ' + r.min.replace(/-/g, '/') + ' to ' + r.max.replace(/-/g, '/'));
  return '';
}
// a field left empty on purpose (a task date can be cleared) is fine; one typed halfway reads empty too, but is badInput
const sdProblem = el => el.value === '' ? (el.validity?.badInput ? tr('日期不完整', 'The date is incomplete') : '') : sdCheck(el.value);
function sdPrepare(el) {
  const r = sdRange();
  if (el.min !== r.min) el.min = r.min;
  if (el.max !== r.max) el.max = r.max;
}
// the key-date panel: 剩 N 天 for the date being typed
function sdKdLeft(el) {
  const small = el.name === 'kdDate' ? el.closest('.v2f-kd-f')?.querySelector(':scope > small') : null;
  if (!small) return;
  const bad = sdProblem(el) || (el.value ? '' : tr('日期不完整', 'The date is incomplete'));
  if (bad) { small.textContent = bad; small.classList.add('v2f-sd-bad'); return; }
  const d = scheduleDay(el.value) - gtToday();
  small.textContent = d === 0 ? tr('今天', 'today') : d > 0 ? tr('剩 ' + d + ' 天', d + ' days left') : tr('已過 ' + -d + ' 天', -d + ' days ago');
  small.classList.remove('v2f-sd-bad');
}
function sdMark(el) {
  const bad = sdProblem(el);
  el.classList.toggle('v2f-sd-invalid', !!bad);
  if (bad) el.title = bad; else el.removeAttribute('title');
}
// let the field's own change handler see the value (once)
function sdCommit(el) {
  el.dataset.sdPass = '1';
  el.dispatchEvent(new Event('change', { bubbles: true }));
  delete el.dataset.sdPass;
}
function sdRevert(el, why) {
  el.value = el.dataset.sdOld || '';
  el.classList.remove('v2f-sd-invalid'); el.removeAttribute('title');
  sdKdLeft(el);
  if (why) notify(why + tr('，已還原為原本的日期。', '; the date was put back.'));
}
document.addEventListener('focusin', e => {
  const el = e.target;
  if (!sdField(el)) return;
  sdPrepare(el);
  if (!el.dataset.sdPending) el.dataset.sdOld = el.value;
  delete el.dataset.sdTyped;
}, true);
// the calendar opens on a click: the field must already carry its range
document.addEventListener('pointerdown', e => { if (sdField(e.target)) sdPrepare(e.target); }, true);
document.addEventListener('keydown', e => {
  const el = e.target;
  if (!sdField(el)) return;
  if (e.key === 'Enter' && !e.isComposing) {
    const bad = sdProblem(el);
    if (bad) { e.preventDefault(); e.stopImmediatePropagation(); sdMark(el); notify(bad + tr('。', '.')); return; }
    delete el.dataset.sdTyped;
    if (el.dataset.sdPending) { delete el.dataset.sdPending; e.preventDefault(); if (el.value !== el.dataset.sdOld) { sdCommit(el); el.dataset.sdOld = el.value; } }
    // the card editor (engine L3631) saves on its own Enter
  } else if (e.key === 'Escape') {
    delete el.dataset.sdTyped;
    if (el.dataset.sdPending || el.value !== el.dataset.sdOld) { delete el.dataset.sdPending; sdRevert(el); if (!el.classList.contains('af16-date-edit')) { e.preventDefault(); e.stopImmediatePropagation(); } }
  } else if (!['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) el.dataset.sdTyped = '1';
}, true);
document.addEventListener('input', e => { if (sdField(e.target)) { sdMark(e.target); sdKdLeft(e.target); } }, true);
document.addEventListener('change', e => {
  const el = e.target;
  if (!sdField(el) || el.dataset.sdPass) return;
  // typed into since it took the focus: hold it until Enter or leaving the field. Not by the focus: when one part is
  // done and the next one takes the keys, the browser sends `change` while document.activeElement is the body for a
  // moment (and not by time either: a busy page can take longer between a key and its change)
  if (el.dataset.sdTyped) { e.stopImmediatePropagation(); el.dataset.sdPending = '1'; return; }
  // picked from the calendar (or the field was left): only a whole date inside the range
  const bad = sdProblem(el);
  if (bad) { e.stopImmediatePropagation(); sdRevert(el, bad); return; }
  el.dataset.sdOld = el.value;
}, true);
document.addEventListener('blur', e => {
  const el = e.target;
  if (!sdField(el)) return;
  const bad = sdProblem(el);
  delete el.dataset.sdTyped;
  if (bad) { delete el.dataset.sdPending; sdRevert(el, el.value !== el.dataset.sdOld ? bad : ''); return; }   // the card editor then saves the old date: nothing changes
  if (el.dataset.sdPending) { delete el.dataset.sdPending; if (el.value !== el.dataset.sdOld) { sdCommit(el); el.dataset.sdOld = el.value; } }
}, true);
{
  // every schedule date field carries its range as soon as it is drawn
  let q = 0;
  const run = () => { q = 0; if (!(typeof isSchedule === 'function' && isSchedule())) return; for (const el of document.querySelectorAll('input[type=date]')) sdPrepare(el); };
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(run); }).observe(document.body, { childList: true, subtree: true });
  run();
  const css = document.createElement('style');
  css.textContent = `input[type=date].v2f-sd-invalid,#inspector input[type=date].v2f-sd-invalid:focus,#view input[type=date].v2f-sd-invalid:focus,body input.af16-date-edit.v2f-sd-invalid{border-color:#B4362B!important;box-shadow:0 0 0 2px rgba(180,54,43,.16)!important;color:#B4362B!important}
.v2f-kd-f small.v2f-sd-bad{color:#B4362B!important;font-weight:600}
.v2f-kd-date button{display:grid!important;place-items:center!important;text-align:center!important;font:600 13px var(--af-ui)!important;font-variant-numeric:tabular-nums}`;
  document.head.append(css);
}
window.afScheduleDates = { range: sdRange, check: sdCheck };
