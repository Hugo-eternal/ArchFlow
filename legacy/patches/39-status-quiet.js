/**
 * @patch DS4
 * @title 架構圖的狀態列不再重複方塊、接腳、線路數量（左側「專案內容」已列出）
 * @layer shell
 * @anchor editor .af2-status .af2-status-stats
 */
/* DS4: in a block design the shell copies the engine's #stats ("4 個方塊 · 6 個接腳 · 3 條線路") into the status bar;
 * the left list already shows the block and wire counts, so that span is hidden there. Other designs (schedule,
 * flowchart, timing) put their own text in the same span and keep it. #stats itself is unchanged. */
{const css=document.createElement('style');css.textContent='.af2-status .af2-status-kind:is([data-kind="function"],[data-kind="power"])~.af2-status-stats{display:none!important}';document.head.append(css)}
window.afStatusQuiet={statsShown:()=>{const s=document.querySelector('.af2-status .af2-status-stats');return !!s&&getComputedStyle(s).display!=='none'}};
