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
  // HX13: the shell gives tool frames allow="clipboard-read; clipboard-write" without an origin, which a srcdoc frame
  // opened from file:// never matches (see EX1, 39c-frame-clipboard.js): Ctrl+C in the tool always said the browser
  // blocked copying. The policy is read when the frame navigates, so it is set before the page is put in.
  if (!/clipboard-write \*/.test(f.getAttribute('allow') || '')) f.setAttribute('allow', 'clipboard-read *; clipboard-write *');
  f.srcdoc = HEX_TOOL_HTML;
}
const HEX_TOOL_SEL = 'iframe.af2-tool-frame[title="Hex/Bin Editor & Compare"]';
new MutationObserver(() => { for (const f of document.querySelectorAll(HEX_TOOL_SEL)) hexToolPage(f); }).observe(document.body, { childList: true, subtree: true });
window.afHexTool = { page: () => HEX_TOOL_HTML, unsaved: () => hexToolUnsaved() };
/* HX3 (2026-12-11): unexported edits in the Hex/Bin tool. Closing the window keeps them (the frame stays), but reloading
 * or closing ArchFlow lost them without a word: the App's beforeunload only knew about the project. Now
 *  - beforeunload also asks while the tool has changed bytes that were not exported;
 *  - the two ways the shell closes the tool from outside its page (click on the dimmed backdrop, Esc while the focus is
 *    in the App) first let the page ask, once per round of edits, as its own × and Esc do (legacy/tools/hex.html,
 *    requestClose). These listeners are on window in the capture phase and registered now, so they run before the
 *    shell's Esc listener, which it adds each time a tool opens. */
function hexToolWin() { const f = document.querySelector(HEX_TOOL_SEL); try { return f?.contentWindow?.__hex ? f.contentWindow : null; } catch (e) { return null; } }
function hexToolShown() { const f = document.querySelector(HEX_TOOL_SEL); return !!f && !f.hidden && !!f.closest('.af2-tool-scrim:not([hidden])'); }
function hexToolUnsaved() { try { return hexToolWin()?.__hex.unsaved() || 0; } catch (e) { return 0; } }
function hexToolAskFirst(ev) {
  if (!hexToolShown()) return false;
  const w = hexToolWin(); let ask = false; try { ask = !!w?.__hex.mustAsk(); } catch (e) { /* ignore */ }
  if (!ask) return false;
  ev.preventDefault(); ev.stopImmediatePropagation();
  w.__hex.requestClose(); return true;
}
window.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !ev.defaultPrevented) hexToolAskFirst(ev); }, true);
window.addEventListener('pointerdown', ev => { if (ev.target?.classList?.contains('af2-tool-scrim')) hexToolAskFirst(ev); }, true);
window.addEventListener('beforeunload', ev => { if (hexToolUnsaved()) { ev.preventDefault(); ev.returnValue = ''; } });
