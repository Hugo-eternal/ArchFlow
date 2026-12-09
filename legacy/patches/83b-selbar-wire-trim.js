/**
 * @patch CQ1
 * @title 線路的浮動選取列拿掉讀錯欄位的「線型」與「箭頭」按鈕（粗細、樣式、箭頭只在右側面板設定）
 * @layer shell
 * @anchor selected .af2-selbar
 */
/* CQ1: the shell builds the wire bar's 線型 group and 箭頭 button from the wire panel's segmented controls by position
 * (2nd = pattern, 3rd = arrow). AD1 put 類型 first in that section, so the bar showed 粗細 drawn as solid / dashed /
 * dotted strokes and took 樣式 (實線 pressed) for the arrow: 箭頭 looked pressed on a wire without an arrow. The panel
 * has the same settings with the right labels, so the two groups are hidden in the bar (CSS; React is not touched). */
{const css=document.createElement('style');css.textContent='.af2-selbar .af2-sb-dashes,.af2-selbar>.af2-sb-btn:is([aria-label="箭頭"],[aria-label="Arrow"]){display:none!important}';document.head.append(css)}
window.afSelbarTrim={hidden:()=>[...document.querySelectorAll('.af2-selbar .af2-sb-dashes,.af2-selbar>.af2-sb-btn:is([aria-label="箭頭"],[aria-label="Arrow"])')].every(e=>getComputedStyle(e).display==='none')};
