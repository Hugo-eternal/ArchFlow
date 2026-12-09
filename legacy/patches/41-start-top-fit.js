/**
 * @patch UX1
 * @title 起始畫面上方列放不下時，先藏標語、再把小工具改成只顯示圖示；「開啟 JSON 專案」「返回編輯」永遠完整可見
 * @layer shell
 * @anchor start .af2-start-top .af2-tool-entry
 */
/* UX1 (critique 2026-12-08 S1): the bar used fixed breakpoints (tagline hidden ≤1600 px, tool names ≤1400 px) set
 * when it had five tools. With Tool Box, the 返回編輯 button after 新建 and English names it no longer fitted between
 * about 1367 and 1780 px, and overflow:hidden cut off its last buttons: 開啟 JSON 專案 showed only 「開」, 返回編輯 not
 * at all. Now the bar is measured: when its content is wider than the bar the tagline goes first, then the tool buttons
 * show only their icon (the name stays in title / aria-label). Buttons that are not tools never shrink. */
function fitStartTop(bar) {
  bar.classList.remove('v2f-tag-off', 'v2f-icons');
  const over = () => bar.scrollWidth > bar.clientWidth + 1;
  if (over()) bar.classList.add('v2f-tag-off');
  if (over()) bar.classList.add('v2f-icons');
}
const startTopObs = new ResizeObserver(es => { for (const e of es) fitStartTop(e.target); });
const startTopSeen = new WeakSet();
function watchStartTop() {
  for (const bar of document.querySelectorAll('.af2-start-top')) {
    if (!startTopSeen.has(bar)) {
      startTopSeen.add(bar); startTopObs.observe(bar);
      // buttons appear later (patches add tools; 返回編輯 after 新建) and names change with the language
      new MutationObserver(() => fitStartTop(bar)).observe(bar, { childList: true, subtree: true, characterData: true });
      fitStartTop(bar);
    }
  }
}
{
  const css = document.createElement('style');
  css.textContent = '.af2-start-top.v2f-tag-off .af2-start-tag{display:none!important}' +
    '.af2-start-top.v2f-icons .af2-tool-entry span{display:none!important}.af2-start-top.v2f-icons .af2-tool-entry{padding:0 9px!important}' +
    '.af2-start-top>.af2-btn:not(.af2-tool-entry),.af2-start-top>.af2-seg{flex-shrink:0}';
  document.head.append(css);
}
// the shell renders the bar again when it returns to the start screen: look for new bars (cheap: no layout read)
new MutationObserver(watchStartTop).observe(document.body, { childList: true, subtree: true });
watchStartTop();
window.afStartTop = { fit: () => document.querySelectorAll('.af2-start-top').forEach(fitStartTop), clipped: () => [...document.querySelectorAll('.af2-start-top>*')].filter(e => { const b = e.getBoundingClientRect(), r = e.parentElement.getBoundingClientRect(); return b.width && b.right > r.right + 1; }).map(e => e.textContent.trim()) };
