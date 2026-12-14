/**
 * @patch PQ10
 * @title 上電時序：數字欄接受全形數字；不是數字時保留原值並說明（aria-invalid）；「1e3」存成 1000 後格子也顯示 1000
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ10 (power-sequence audit 2026-12-14): wrong input in the number cells went unexplained. The voltage cell dropped
 * full-width 「５」「－7」, 「3,3」 and 「3.3 mV」 back to the old value without a word and read 「0x10」 as 16; the delay
 * cell (a number input) turned an unfinished 「2e」 into 0 (the browser reports badInput with an empty value); 「1e3」 was
 * stored as 1000 while the cell still showed 「1e3」. The cell's commit (te, v) now:
 * - turns full-width characters into ASCII (NFKC) in number cells only (names keep their 「（」「／」);
 * - accepts a plain decimal number (sign, digits, point, exponent) and nothing else; for anything else, or a number
 *   input with badInput, it keeps the old value, marks the cell aria-invalid until the next keystroke and says why in
 *   the shell's notice;
 * - writes the stored number back into a number input, so 「1e3」 shows as 1000.
 * Enter passes its event to the commit so that the input is known on that path too. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  const NUM = '/^[-+]?(\\d+\\.?\\d*|\\.\\d+)(e[-+]?\\d+)?$/i';
  frameSrcFix('af2-seq-frame', 'PQ10 commit knows its input and explains bad numbers',
    'let v=()=>{let x=f.current;if(f.current=null,x===null)return;if(d){let D=x',
    U('let v=af2V=>{let x=f.current;if(f.current=null,x===null)return;const af2I=af2V?.currentTarget,af2B=()=>{s(null),af2I?.setAttribute("aria-invalid","true"),ha?.toast({text:x.trim()?c(`「${x.trim()}」不是有效的數字，已保留原值。`,`“${x.trim()}” is not a number; the value was kept.`):c("輸入的不是有效的數字，已保留原值。","That is not a number; the value was kept.")})};(r==="number"||d)&&(x=x.normalize("NFKC"));if(r==="number"&&!d&&af2I?.validity?.badInput)return af2B();if(d){let D=x'));
  frameSrcFix('af2-seq-frame', 'PQ10 voltage accepts decimal numbers only',
    'if(s(null),D!==""&&!Number.isFinite(Number(D)))return;',
    `if(s(null),D!==""&&!${NUM}.test(D))return af2B();`);
  frameSrcFix('af2-seq-frame', 'PQ10 number cells accept decimal numbers only and show the stored value',
    's(null),!(r==="number"&&x!==""&&!Number.isFinite(Number(x)))&&String(B)!==String(t??"")&&a(B)}',
    `if(r==="number"&&x.trim()!==""&&!${NUM}.test(x.trim()))return af2B();s(null),String(B)!==String(t??"")&&a(B),r==="number"&&af2I&&B!==""&&(af2I.value=String(B))}`);
  frameSrcFix('af2-seq-frame', 'PQ10 Enter passes its event to the commit',
    'x.key==="Enter"&&(v(),x.currentTarget.blur())',
    'x.key==="Enter"&&(v(x),x.currentTarget.blur())');
  frameSrcFix('af2-seq-frame', 'PQ10 typing clears aria-invalid',
    'onChange:x=>{f.current=x.target.value,s(x.target.value)}',
    'onChange:x=>{x.target.removeAttribute("aria-invalid"),f.current=x.target.value,s(x.target.value)}');
}
