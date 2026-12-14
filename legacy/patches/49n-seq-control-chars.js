/**
 * @patch PQ7
 * @title 上電時序：名稱等文字的控制字元（Word 表格的手動換行 U+000B）在輸入時換成空白或移除，匯出的 SVG／PNG 不再失敗
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ7 (power-sequence audit 2026-12-14): a name holding U+000B (Word's manual line break, which comes along when a table
 * cell is pasted) made the SVG export invalid XML, and PNG and 複製圖片 failed (「匯出失敗，請改用 SVG」, the SVG was
 * broken too). Every change of the editor's document goes through Vt; it now cleans the strings of the new document:
 * U+000B and U+000C (line breaks typed in Word) become a space, the other control characters (not tab, line feed or
 * carriage return) are removed, as AQ4 does for the other designs. The export also removes them from the serialized SVG,
 * in case a document reached the editor another way. Opening a file cleans them in the engine (L556, afStripControl). */
frameSrcFix('af2-seq-frame', 'PQ7 clean control characters on every change',
  'let Z=m2(O);return w(Z),H&&R(O),Z',
  'let Z=m2(O);return w(Z),(function af2C(o){for(const k in o){const v=o[k];typeof v=="string"?o[k]=v.replace(/[\\v\\f]/g," ").replace(/[\\0-\\b\\x0e-\\x1f]/g,""):v&&typeof v=="object"&&af2C(v)}})(Z),H&&R(O),Z');
frameSrcFix('af2-seq-frame', 'PQ7 preview SVG without control characters',
  'new XMLSerializer().serializeToString(U.current),rt=',
  'new XMLSerializer().serializeToString(U.current).replace(/[\\0-\\b\\v\\f\\x0e-\\x1f]/g,""),rt=');
frameSrcFix('af2-seq-frame', 'PQ7 SVG download without control characters',
  're(new Blob([new XMLSerializer().serializeToString(U.current)]',
  're(new Blob([new XMLSerializer().serializeToString(U.current).replace(/[\\0-\\b\\v\\f\\x0e-\\x1f]/g,"")]');
