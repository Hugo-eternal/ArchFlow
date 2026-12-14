/**
 * @patch PQ29
 * @title 上電時序用詞：英文單複數（1 row）、底部「Add control signal」、觸發欄標題與選單一致為「觸發來源」、匯入的說明不再提「示範版」
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ29 (power-sequence audit 2026-12-14): wording.
 * - English said 「1 hidden rows skipped」 and 「1 rows」 (複製時序表 notice, export subtitle): singular for one.
 * - The table's bottom 「Add signal」 added a control signal at once while the toolbar's 「Add signal ▾」 is a menu of five
 *   kinds; the bottom one is 「Add control signal」, as the Chinese 「新增控制訊號」.
 * - The trigger column was headed 「在誰完成之後開始」 while its menus are named 「觸發來源」 and the copied table's
 *   header says 「觸發來源」: the header now says 「觸發來源」／"Trigger" and keeps the explanation as its title.
 * - The template menu's import said 「由 Power Sequence 示範版儲存的檔案」 and its error 「由此示範匯出」; users do not know
 *   that demo. They now say what the file must hold. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  const fix = (id, find, replace) => frameSrcFix('af2-seq-frame', 'PQ29 ' + id, U(find), U(replace));
  fix('copied table plural', '(${l} rows${d?`, ${d} hidden rows skipped`:""})', '(${l} ${l===1?"row":"rows"}${d?`, ${d} hidden ${d===1?"row":"rows"} skipped`:""})');
  fix('export subtitle plural', '`${r.rails.filter(vt=>!vt.hidden).length} rows`', '`${r.rails.filter(vt=>!vt.hidden).length} ${r.rails.filter(vt=>!vt.hidden).length===1?"row":"rows"}`');
  fix('add control signal', 'c("新增控制訊號","Add signal")', 'c("新增控制訊號","Add control signal")');
  fix('trigger header', 'children:v?c("在誰完成之後開始","Starts after"):c("在誰關閉之後開始","Starts after")', 'title:v?c("在誰完成之後開始","Starts after"):c("在誰關閉之後開始","Starts after"),children:c("觸發來源","Trigger")');
  fix('import hint', 'c("由 Power Sequence 示範版儲存的檔案","A file saved by the Power Sequence demo")', 'c("取代目前的列；檔案需含時序列（rails）","Replaces the current rows; the file needs sequence rows (rails)")');
  fix('import error', 'c("無法讀取：請選擇由此示範匯出的 JSON 檔。","Could not read that file. Choose a JSON file saved by this editor.")', 'c("無法讀取：請選擇含時序列（rails）的 JSON 檔。","Could not read that file. Choose a JSON file with sequence rows (rails).")');
}
