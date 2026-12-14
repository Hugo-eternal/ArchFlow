/**
 * @patch FQ5
 * @title 流程圖：文字裡的控制字元（Word 貼上的手動換行 U+000B）在輸入與開檔時換成空白或移除，匯出的 SVG／PNG 不再失敗
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ5 (flowchart audit 2026-12-14, as PQ7): a step text, link label, column title or chart title holding U+000B (Word's
 * manual line break comes along when a table cell is pasted) or another control character made the SVG export invalid
 * XML (still announced 「已匯出 SVG。」), the PNG preview read 「0 × 0 px」 and its download failed without a word; opening
 * a file kept them. Every document the editor takes (edits, undo, loading) goes through Xa; it now cleans the strings
 * there: U+000B and U+000C become a space, the other control characters (not tab, line feed or carriage return) and
 * U+FFFE／U+FFFF are removed. The SVG text is cleaned once more, and a picture that does not load tells the person
 * (54). Opening a file cleans them in the engine (L556, L557: afStripControl, as AQ4). */
frameSrcFix('af2-flow-frame', 'FQ5 clean control characters on every document',
  'Xa=l=>{d.current=l,n(l)}',
  'Xa=l=>{(function af2C(o){for(const k in o){const v=o[k];typeof v=="string"?/[\\0-\\b\\v\\f\\x0e-\\x1f\\ufffe\\uffff]/.test(v)&&(o[k]=v.replace(/[\\v\\f]/g," ").replace(/[\\0-\\b\\x0e-\\x1f\\ufffe\\uffff]/g,"")):v&&typeof v=="object"&&af2C(v)}})(l),d.current=l,n(l)}');
frameSrcFix('af2-flow-frame', 'FQ5 SVG without control characters',
  'serializeToString(g),w:H-B',
  'serializeToString(g).replace(/[\\0-\\b\\v\\f\\x0e-\\x1f\\ufffe\\uffff]/g,""),w:H-B');
