/**
 * @patch UX13
 * @title 起始畫面精簡：小工具只列在右下的「小工具」卡片（上方列不再重複）；卡片依右側面板寬度排成 6／3／2 欄，1024 px 不再被截斷；上電時序等有「入門」範本的類型預設選入門範本
 * @layer shell
 * @anchor start .af2-start-top
 * @anchor start .af2-tools-home .af2-tool-tile
 */
/* UX13 (critique 2026-12-08 S3, P3): the start screen offered about 22 choices, and the six tools appeared twice (top
 * bar and the 小工具 card); at 1024 px the card's six tiles were 55 px wide and their names ran under each other; the
 * power-sequence type preselected its hardest example (車用顯示控制器, 12 rows) while 「入門 MCU 系統」 was fourth.
 * Now the top bar keeps the language switch, 開啟 JSON 專案 and 返回編輯; its tool buttons are hidden (still in the page:
 * 43-editor-tools.js takes the shell tools' open handlers from them). The tiles follow the board's width (89-toolbox.js).
 * When a design type is chosen with 範本 and the type has an example whose name starts with 「入門」 (Starter), that one
 * is selected unless the user already picked an example for this type. */
{
  const css = document.createElement('style');
  css.textContent = '.af2-start-top .af2-tool-entry{display:none!important}';
  document.head.append(css);
}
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
