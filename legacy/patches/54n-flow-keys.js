/**
 * @patch FQ13
 * @title 流程圖：快速鍵清單只列流程圖有效的鍵（方向鍵 10 px、Shift 1 px、Enter／F2、Esc、Delete、Ctrl＋C／V／D／A、步驟清單）；Ctrl＋X 與 A／T／B／P／G／F 在流程圖會說明而不是沒反應
 * @layer shell
 * @anchor keys [role=dialog].af2-keys .af2-keys-grid section dl
 */
/* FQ13 (flowchart audit 2026-12-14; user: A, as PQ14): the shortcut sheet opened in a flowchart listed every section
 * (the block rows of 一般, Alt-drag, the single keys A／T／B／P／G／F, mouse, canvas, multi-select, the power sequence,
 * the fishbone, the schedule), and 「Shift ↑ 一次移動 10 px／加 Shift 一次五格」 was the opposite of the flowchart (the
 * arrows move 10 px, Shift + arrow 1 px); Ctrl+X and F did nothing and said nothing.
 * - In a flowchart the sheet shows only 一般 (without the block rows, as a schedule) and 流程圖, which now also lists
 *   Enter／F2, Esc, Delete, the arrows, Ctrl+C／D／A and the Steps list (FQ9).
 * - Ctrl+X (with no text selected) and A／T／B／P／G／F (with no step selected: then a letter renames the step) say
 *   what to use instead in the status bar, whether the focus is in the app or in the editor. */
const flowOn = () => { try { return currentDesign()?.type === 'flowchart'; } catch { return false; } };
function fillFlowSheet(sheet) {
  if (!flowOn()) return;
  const grid = sheet.querySelector('.af2-keys-grid');
  if (!grid) return;
  const secs = [...grid.querySelectorAll('section')], title = s => s.querySelector('h3')?.textContent.trim() || '';
  for (const s of secs) if (!s.hidden && !/^(一般|General|流程圖|Flowchart)$/.test(title(s))) s.hidden = true;
  for (const s of secs.filter(s => /^(一般|General)$/.test(title(s))))
    for (const r of s.querySelectorAll('.af2-keys-row')) if (!r.hidden && SCHED_HIDE_ROWS.has(r.querySelector('dt')?.textContent.replace(/\s+/g, ''))) r.hidden = true;
  const own = secs.find(s => /^(流程圖|Flowchart)$/.test(title(s)))?.querySelector('dl');
  if (!own || own.dataset.v2fFlowKeys) return;
  own.dataset.v2fFlowKeys = '1';
  own.prepend(
    keyRow(['Enter'], tr('改寫選取的步驟（F2 也可以）', 'Rename the selected step (F2 too)')),
    keyRow(['↑↓←→'], tr('移動選取的圖形 10 px；加 Shift 一次 1 px（細調）', 'Move the selected shapes 10 px; with Shift 1 px (fine)')),
    keyRow(['Delete'], tr('刪除選取的圖形或連線', 'Delete the selected shapes or link')),
    keyRow(['Esc'], tr('取消選取', 'Clear the selection')),
    keyRow(['Ctrl', 'C'], tr('複製選取的圖形（Ctrl＋V 貼上）', 'Copy the selected shapes (Ctrl+V pastes)')),
    keyRow(['Ctrl', 'D'], tr('原地複製選取的圖形', 'Duplicate the selected shapes')),
    keyRow(['Ctrl', 'A'], tr('選取全部圖形', 'Select every shape')),
    keyRow(['Ctrl', 'Z'], tr('復原流程圖的修改；每個流程圖各自保留，切換設計再切回來仍可復原，切換語系後會清空（資料不變）', 'Undo a flowchart change; each flowchart keeps its own history across design switches, a language switch clears it (the data stays)')),
    keyRow([tr('步驟清單', 'Steps')], tr('沒有選取時，右側面板的步驟清單可用鍵盤選取步驟', 'With nothing selected, the Steps list in the side panel picks a step from the keyboard')));
}
const FLOW_KEY_TEXT = {
  cut: () => tr('流程圖沒有剪下；請用 Ctrl＋C 複製、Delete 刪除，再 Ctrl＋V 貼上。', 'A flowchart has no cut; use Ctrl+C to copy, Delete to delete, then Ctrl+V to paste.'),
  key: () => tr('流程圖沒有 A、T、B、P、G、F 單鍵；新增步驟請從左側「圖形」點選或拖曳，整理在工具列的「整理版面」，適合畫面在右下角。',
    'A flowchart has no A, T, B, P, G or F keys; add steps from Shapes on the left, use Tidy layout on the toolbar; Fit is at the bottom right.'),
};
new MutationObserver(() => { const s = document.querySelector('[role=dialog].af2-keys'); if (s) fillFlowSheet(s); }).observe(document.body, { childList: true, subtree: true });
window.addEventListener('keydown', e => {
  if (!flowOn() || e.altKey || e.shiftKey || editingText(e) || widgetKeys(e) || document.querySelector('dialog[open], [role=dialog]:not([hidden]):not(.af2-keys)')) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'x') { e.preventDefault(); e.stopImmediatePropagation(); notify(FLOW_KEY_TEXT.cut()); }
  else if (!mod && ['a', 't', 'b', 'p', 'g', 'f'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); notify(FLOW_KEY_TEXT.key()); }
}, true);
// the editor (its key handler, after FQ8's widget check) asks for the same notices
frameSrcFix('af2-flow-frame', 'FQ13 keys that do nothing in a flowchart say so',
  'if(u.key==="?"&&!k.nodes.length){u.preventDefault(),W(H=>H==="help"?null:"help");return}let B=',
  'if(u.key==="?"&&!k.nodes.length){u.preventDefault(),W(H=>H==="help"?null:"help");return}if(Bt&&!u.altKey&&!u.shiftKey){if(L&&y==="x"&&!String(getSelection()||"").trim()){u.preventDefault();window.parent.afFlowKeys?.say("cut");return}if(!L&&!k.nodes.length&&["a","t","b","p","g","f"].includes(y)){u.preventDefault();window.parent.afFlowKeys?.say("key");return}}let B=');
window.afFlowKeys = { fill: fillFlowSheet, say: kind => notify(FLOW_KEY_TEXT[kind]()) };
