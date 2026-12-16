/**
 * @patch FQ41
 * @title 流程圖用詞一致：右側統計「步驟（含判斷）」、英文 Connections、範本說明「16 個步驟」、英文訊息改用直引號（思源黑體下彎引號是全形）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ41 (flowchart audit 2026-12-14): the words for the same things differed:
 * - the side panel read 「16 步驟／2 判斷」 (the 16 already hold the 2 decisions: read as 18); it reads 步驟（含判斷）;
 * - English said Links there and connections everywhere else; it says Connections;
 * - the start example read 「16 步」 where the rest says 步驟 (JSON export: 個圖形, as the status bar, FQ41 in 54);
 * - the English messages quoted step names with curly quotes, which Source Han Sans (FQ12) draws full width
 *   (「Hover a shape for four “+” handles」 had wide gaps): they use straight quotes, and the hint none; the lanes tip
 *   「Drag a column’s right edge」 too (2026-12-16, found with LQ11).
 * The English save notice (engine L472) reads 「Exported the editable JSON project.」 (was 「Editable project exported JSON
 * Project.」). */
const FLOW_WORDS = [
  ['side panel steps', U('.length}),(0,c.jsx)("span",{children:r("步驟","Steps")})'), U('.length}),(0,c.jsx)("span",{children:r("步驟（含判斷）","Steps incl. decisions")})')],
  ['side panel connections', U('r("連線","Links")'), U('r("連線","Connections")')],
  ['example steps', U('zhSub:"16 步：'), U('zhSub:"16 個步驟：')],
  ['hint quotes', 'Hover a shape for four \\u201C+\\u201D handles', 'Hover a shape for its four + handles'],
  ['exits quotes', '`Decision \\u201C${n(h)}\\u201D has ${k.length} exit(s)', '`Decision "${n(h)}" has ${k.length} exit(s)'],
  ['branch quotes', '`Decision \\u201C${n(h)}\\u201D has an unlabelled branch', '`Decision "${n(h)}" has an unlabelled branch'],
  ['stops quotes', '`Flow stops after \\u201C${n(h)}\\u201D.`', '`Flow stops after "${n(h)}".`'],
  ['reach quotes', '`\\u201C${n(f)}\\u201D cannot be reached from the start.`', '`"${n(f)}" cannot be reached from the start.`'],
  ['example quotes', '`Loaded \\u201C${l.en}\\u201D.', '`Loaded "${l.en}".'],
  // 2026-12-16 (found with LQ11): the lanes tip under the column list still had a curly apostrophe
  ['lane tip apostrophe', 'Drag a column\\u2019s right edge', "Drag a column's right edge"],
];
for (const [id, find, replace] of FLOW_WORDS) frameSrcFix('af2-flow-frame', 'FQ41 ' + id, find, replace);
