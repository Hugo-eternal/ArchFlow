/**
 * @patch LQ11
 * @title 英文元件庫底部說明的彎引號（part’s）改成直引號，與其他英文字串一致
 * @layer shell
 * @anchor editor [data-cmd="parts"]
 */
// LQ11 (parts library audit 2026-12-15): the English footer of the parts panel ("…a wire dragged from a part’s end…")
// is the only English string of the shell's parts panel with a curly apostrophe; the rest of the English UI uses ASCII.
// The text lives in the shell bundle (no source), so the footer's text node is corrected once the panel is drawn. React
// compares its own props, not the DOM, so it does not write the old text back; the Chinese footer has no apostrophe.
function partsQuote() {
  const foot = document.querySelector('.af2-parts .af2-parts-foot'); if (!foot) return;
  for (const n of foot.childNodes) if (n.nodeType === 3 && n.nodeValue.includes('’')) n.nodeValue = n.nodeValue.replace(/’/g, "'");
}
onBodyChange(partsQuote);
window.afPartsQuote = partsQuote;
