/**
 * @patch HX0
 * @title Hex/Bin Editor & Compare 的工具頁改由 legacy/tools/hex.html 提供（原本是引擎裡跳脫過的字串 vg，無法直接維護）
 * @layer shell
 * @anchor tool .af2-tool-scrim:not([hidden]) [role=dialog]
 * @embed HEX_TOOL_HTML legacy/tools/hex.html
 */
/* HX0 (2026-12-11, user: Hex/Bin 編輯比對升級，從 HX0 開始): the shell loads the Hex/Bin tool from the engine string vg
 * (L6763–7486, with ` ${ and CJK escaped), which cannot be edited sensibly. The page now lives in legacy/tools/hex.html
 * and replaces the frame's srcdoc as the iframe is inserted, before its first document runs (the same timing as the
 * EDID / Pattern fixes in 55-edid-hex-import.js). The frame stays in the DOM after closing, so this runs once and later
 * openings keep the tool's state. vg is left in the engine for now so the engine line numbers do not move. */
function hexToolPage(f) {
  if (!f || f.dataset.v2fHex) return;
  f.dataset.v2fHex = '1';
  if (f.getAttribute('srcdoc') !== HEX_TOOL_HTML) f.srcdoc = HEX_TOOL_HTML;
}
const HEX_TOOL_SEL = 'iframe.af2-tool-frame[title="Hex/Bin Editor & Compare"]';
new MutationObserver(() => { for (const f of document.querySelectorAll(HEX_TOOL_SEL)) hexToolPage(f); }).observe(document.body, { childList: true, subtree: true });
window.afHexTool = { page: () => HEX_TOOL_HTML };
