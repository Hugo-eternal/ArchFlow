/**
 * @patch PQ17
 * @title 上電時序表的文字欄（名稱、備註、步驟標籤）滑鼠停留時顯示完整內容（title）；類型欄最小寬改為放得下最長選項（49d）
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ17 (power-sequence audit 2026-12-14): at common widths the table still cut text that VS11 did not cover: the name
 * 「面板 AVDD／VGH／VGL」 at 1366, and the notes, which are 150 px wide by design (a note such as 「點火開／關，觸發上電與
 * 斷電」 needs 185). The text cells (te) now carry the whole value as their title, so it can be read without editing the
 * cell; the type column's minimum (122–126 px needed) is in 49d. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ17 text cells show their value as a title',
    U('title:d?c("可輸入負電壓，例如 -7","Negative voltages are fine, e.g. -7"):void 0'),
    U('title:d?c("可輸入負電壓，例如 -7","Negative voltages are fine, e.g. -7"):r==="text"&&g!==""&&g!=null?String(g):void 0'));
}
