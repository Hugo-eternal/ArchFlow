/**
 * @patch HX0
 * @title Hex/Bin Editor & Compare：工具內有未匯出的修改時，從工具外關閉（點背景、App 的 Esc）或重新整理 ArchFlow 前先詢問（HX3）
 * @layer shell
 * @anchor tool .af2-tool-scrim:not([hidden]) [role=dialog]
 */
/* HX0 (2026-12-11) moved the tool's page to legacy/tools/hex.html; since TL3 it is loaded by 55a-tool-pages.js with the
 * other built-in tool pages. */
const HEX_TOOL_SEL = 'iframe.af2-tool-frame[title="Hex/Bin Editor & Compare"]';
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
