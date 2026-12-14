/**
 * @patch AC3
 * @title 四種設計的匯出對話框一致：標題「匯出與預覽」、右下「取消」＋「下載 PNG／SVG／JSON」；架構圖預設 2×，會修改設計的按鈕移到「版面與字體」（匯出裡改為連結）；時程匯出按鈕移到頁尾；本檔只改上電時序對話框的標題
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* AC3 (critique 2026-12-09, P1): the four export dialogs differed in title, main button and its place, default
 * resolution, and the architecture one held four buttons that changed the design. The changes live where each dialog
 * is built: architecture L251 (取消, 下載 PNG, 2×), L400 (取消 closes, the main button names the format), L10425–10426
 * (one link to 版面與字體 in place of the buttons), L10431–10433 and L10392 (版面與字體 gets a 方塊大小 row; its rows
 * sit inside the dialog body); 46-export-foot.js (放大預覽 · 取消 · 下載); schedule L700/L707/L89 (footer with 取消 and
 * the download button, 重新預覽 removed: the preview follows every option); 54-flow-export.js (下載 PNG／SVG).
 * The power-sequence dialog belongs to the shell's srcdoc editor, so only its title is changed here, as the frame is
 * inserted (FRAME_SRC_FIXES): 匯出預覽 → 匯出與預覽, like the other three. Its layout (destination cards, 下載 PNG in the
 * options column) stays: it is minified source without a stable place to move it. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'AC3 export title (label)', U('"aria-label":c("匯出預覽","Export preview")'), U('"aria-label":c("匯出與預覽","Export and preview")'));
  frameSrcFix('af2-seq-frame', 'AC3 export title (heading)', U('"strong",{children:c("匯出預覽","Export preview")}'), U('"strong",{children:c("匯出與預覽","Export and preview")}'));
}
