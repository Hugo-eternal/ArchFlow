/**
 * @patch FQ17
 * @title 流程圖：Mermaid 匯出的文字中 < > # 改用 Mermaid 的字元碼，「a <f> & g」「N <no>」「#35;」不再遺失或變形
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ17 (flowchart audit 2026-12-14): the Mermaid export quoted a step's text and changed only " to #quot;. Mermaid reads
 * the quoted text as HTML and #…; as a character code, so 「a <f> & g」 became 「a  & g」, the label 「N <no>」 became
 * 「N 」, <b>bold</b> lost its tags and 「line2 #35;」 became 「line2 #」 (checked with mermaid 11). # < > are now written as
 * #35; #lt; #gt; (before " → #quot;, and the line breaks stay <br/>), which Mermaid shows as the characters typed. */
frameSrcFix('af2-flow-frame', 'FQ17 Mermaid text keeps < > and #',
  'replace(/"/g,"#quot;").replace(/\\n/g,"<br/>")',
  'replace(/#/g,"#35;").replace(/</g,"#lt;").replace(/>/g,"#gt;").replace(/"/g,"#quot;").replace(/\\n/g,"<br/>")');
