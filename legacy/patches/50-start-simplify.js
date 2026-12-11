/**
 * @patch UX13
 * @title 起始畫面精簡：上方列的小工具固定只顯示圖示（名稱在提示與 aria-label；UX20），右下「小工具」卡片列名稱；卡片依右側面板寬度排成 6／3／2 欄，1024 px 不再被截斷；上電時序等有「入門」範本的類型預設選入門範本
 * @layer shell
 * @anchor start .af2-start-top
 * @anchor start .af2-tools-home .af2-tool-tile
 */
/* UX13 (critique 2026-12-08 S3, P3): the start screen offered about 22 choices, and the six tools appeared twice (top
 * bar and the 小工具 card); at 1024 px the card's six tiles were 55 px wide and their names ran under each other; the
 * power-sequence type preselected its hardest example (車用顯示控制器, 12 rows) while 「入門 MCU 系統」 was fourth.
 * The top bar keeps the language switch, 開啟 JSON 專案 and 返回編輯. UX20 (user 2026-12-09): the tool buttons stay in
 * the top bar as icons only (their name is in title and aria-label, set by 80-gamma-tuner.js / 89-toolbox.js), so a
 * tool opens in one click from the top while the 小工具 card shows the names. The icons are 36 px wide and never
 * shrink; 41-start-top-fit.js still hides the tagline first when the bar is short. The tiles follow the board's width
 * (89-toolbox.js).
 * When a design type is chosen with 範本 and the type has an example whose name starts with 「入門」 (Starter), that one
 * is selected unless the user already picked an example for this type. */
{
  const css = document.createElement('style');
  css.textContent = '.af2-start-top .af2-tool-entry span{display:none!important}' +
    '.af2-start-top .af2-tool-entry{padding:0!important;width:36px;min-width:36px;justify-content:center;flex-shrink:0}' +
    '.af2-start-top .af2-tool-entry+.af2-tool-entry{margin-left:-6px}' +
    '.v2f-start-sep{flex:0 0 1px;align-self:center;height:20px;background:var(--af2-line,#D9E1E8)}' +
    // the tool tips hang below the bar: clip only sideways (41-start-top-fit.js keeps the content from overflowing)
    '.af2-start-top{overflow-x:clip!important;overflow-y:visible!important;position:relative;z-index:3}';
  document.head.append(css);
}
/* VS39: the bar read as one row of eleven equal things: language, six coloured tool icons, then 開啟 JSON 專案 and
 * 返回編輯. Thin separators make three groups (language | tools | project), as a toolbar groups its actions; the tool
 * icons sit closer to each other than to their neighbours. The separators are decoration (aria-hidden). */
function startTopSeparators() {
  for (const bar of document.querySelectorAll('.af2-start-top')) {
    const tools = bar.querySelectorAll(':scope > .af2-tool-entry'); if (!tools.length) continue;
    const first = tools[0], last = tools[tools.length - 1];
    const sep = which => { let el = bar.querySelector(`:scope > .v2f-start-sep.is-${which}`); if (!el) { el = document.createElement('span'); el.className = 'v2f-start-sep is-' + which; el.setAttribute('aria-hidden', 'true'); } return el; };
    const a = sep('before'), b = sep('after');
    if (first.previousElementSibling !== a) first.before(a);
    if (last.nextElementSibling !== b) last.after(b);
  }
}
new MutationObserver(startTopSeparators).observe(document.body, { childList: true, subtree: true });
startTopSeparators();
const starterPicked = new Set();   // types whose example the user chose by hand
function starterTemplate() {
  const type = document.querySelector('.af2-type[aria-checked="true"]')?.dataset.kind; if (!type || starterPicked.has(type)) return;
  const list = document.querySelector('.af2-choices'); if (!list) return;
  const choices = [...list.querySelectorAll('.af2-choice')]; if (choices.length < 2) return;
  const starter = choices.find(c => /^\d*\s*(入門|Starter)/.test((c.querySelector('strong')?.textContent || c.textContent).trim()) || /入門|Starter/.test(c.querySelector('strong')?.textContent || ''));
  if (starter && starter.getAttribute('aria-checked') !== 'true') starter.click();
}
document.addEventListener('click', e => {
  const c = e.target.closest?.('.af2-choices .af2-choice');
  if (c && e.isTrusted) { const type = document.querySelector('.af2-type[aria-checked="true"]')?.dataset.kind; if (type) starterPicked.add(type); }
  if (e.target.closest?.('.af2-type')) requestAnimationFrame(starterTemplate);
}, true);
window.afStartSimplify = { starter: starterTemplate };
