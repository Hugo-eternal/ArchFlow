/**
 * @patch VS36
 * @title 啟動時狀態列「目前設計：…」用設計的現名（上電時序範本在英文介面會改成英文名）
 * @layer engine
 */
/* VS36 (UI audit 2026-12-11): a power-sequence design made from a template keeps the template's name in the other
 * language too: in English 「入門 MCU 系統」 becomes "Starter MCU system". The sequence bundle (no source) does that rename
 * while the app starts, after activateDesign has already written "Current design: 入門 MCU 系統" in the status bar, so the
 * breadcrumb and the status bar named the same design differently (switching to English, or opening such a project
 * in English). Once everything has loaded, a status message that names the current design by an old name is written
 * again with its name now. Any other message is left as it is. */
function designNoticeFresh() {
  const el = document.getElementById('notice'), d = typeof currentDesign === 'function' ? currentDesign() : null;
  if (!el || !d) return false;
  const m = /^\s*(?:目前設計：|Current design: )(.*)$/.exec(el.textContent);
  if (!m || m[1] === d.name) return false;
  notify(tr('目前設計：', 'Current design: ') + d.name);
  return true;
}
queueMicrotask(designNoticeFresh);
window.afDesignNoticeFresh = designNoticeFresh;
