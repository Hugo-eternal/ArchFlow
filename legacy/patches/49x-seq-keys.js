/**
 * @patch PQ14
 * @title 上電時序：快速鍵清單只列時序有效的鍵並補上 F2、Esc；A／T／B／P／G／F 與 Ctrl＋A／C／X／V／D 在時序會說明而不是沒反應（Ctrl＋D 不再打開瀏覽器書籤）
 * @layer shell
 * @anchor keys [role=dialog].af2-keys .af2-keys-grid section dl
 */
/* PQ14 (power-sequence audit 2026-12-14; user 2026-12-14: A, as SQ26 for schedules): the shortcut sheet (?) opened in a
 * power sequence listed all its sections (the block-only Ctrl+C／X／V／D／A, Alt-drag, the single keys A／T／B／P／G／F,
 * mouse and canvas, the flowchart and the schedule), while the 上電時序 section left out F2 and Esc; those keys did
 * nothing and said nothing in a sequence, and Ctrl+D opened the browser's bookmark dialog.
 * - In a sequence the sheet shows only 一般 (without the block rows SQ26 hides in a schedule) and 上電時序, which also
 *   lists F2 and Esc (and, PQ31, what Shift does on a dragged dot; PQ34, that a language switch clears its undo history).
 * - The keys say what to use instead in the status bar, whether the focus is in the app or in the editor (the editor's
 *   own key handler calls window.afSeqKeys.say); Ctrl+C／X with text selected still copies it. */
const seqOn = () => { try { return currentDesign()?.type === 'sequence'; } catch { return false; } };
function fillSequenceSheet(sheet) {
  if (!seqOn()) return;
  const grid = sheet.querySelector('.af2-keys-grid');
  if (!grid) return;
  // other patches add their sections and rows as the sheet opens (魚骨圖, the block rows): hide on every call
  const secs = [...grid.querySelectorAll('section')], title = s => s.querySelector('h3')?.textContent.trim() || '';
  for (const s of secs) if (!s.hidden && !/^(一般|General|上電時序|Power sequence)$/.test(title(s))) s.hidden = true;
  for (const s of secs.filter(s => /^(一般|General)$/.test(title(s))))
    for (const r of s.querySelectorAll('.af2-keys-row')) if (!r.hidden && SCHED_HIDE_ROWS.has(r.querySelector('dt')?.textContent.replace(/\s+/g, ''))) r.hidden = true;
  const own = secs.find(s => /^(上電時序|Power sequence)$/.test(title(s)))?.querySelector('dl');
  if (!own || own.dataset.v2fSeqKeys) return;
  own.dataset.v2fSeqKeys = '1';
  own.append(
    keyRow(['F2'], tr('重新命名選取的列（同 Enter）', 'Rename the selected row (as Enter)')),
    keyRow(['Esc'], tr('取消選取的列', 'Clear the row selection')),
    // PQ31 (user 2026-12-14: B, keep both meanings and say so): Shift is coarse on the arrows, fine on a dragged dot
    keyRow(['Shift', tr('拖曳', 'Drag')], tr('拖曳圓點時每步 0.1 ms（細調）；←→ 加 Shift 則是 ±5 ms（粗調）', 'Dragging a dot moves 0.1 ms a step (fine); Shift with ← → moves ±5 ms (coarse)')),
    // PQ34 (user 2026-12-14: A, accept and say so): the editor is rebuilt on a language switch and its undo history is not kept
    keyRow(['Ctrl', 'Z'], tr('復原時序的修改；切換語系後時序的復原紀錄會清空（資料不變）', 'Undo a sequence change; switching the language clears the sequence undo history (the data stays)')));
}
const SEQ_KEY_TEXT = {
  ctrl: () => tr('上電時序的列不能用 Ctrl＋C／X／V／D／A 複製、貼上或全選；複製一列請按列上的「複製一列」，整張表請用「匯出」→「複製時序表」。',
    'Power-sequence rows cannot be copied, pasted or all selected with Ctrl+C / X / V / D / A; use Duplicate on a row, or Export → Copy table.'),
  key: () => tr('上電時序沒有 A、T、B、P、G、F 單鍵；新增列請用工具列的「新增電源軌」或「新增訊號」，適合寬度在右上角。',
    'A power sequence has no A, T, B, P, G or F keys; add rows with Add rail or Add signal on the toolbar; Fit width is at the top right.'),
};
new MutationObserver(() => { const s = document.querySelector('[role=dialog].af2-keys'); if (s) fillSequenceSheet(s); }).observe(document.body, { childList: true, subtree: true });
window.addEventListener('keydown', e => {
  if (!seqOn() || e.altKey || e.shiftKey || editingText(e) || widgetKeys(e) || document.querySelector('dialog[open], [role=dialog]:not([hidden]):not(.af2-keys)')) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && ['c', 'x', 'v', 'd', 'a'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); notify(SEQ_KEY_TEXT.ctrl()); }
  else if (!mod && ['a', 't', 'b', 'p', 'g', 'f'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); notify(SEQ_KEY_TEXT.key()); }
}, true);
// the editor (its key handler, after PQ12's widget check) asks for the same notices
frameSrcFix('af2-seq-frame', 'PQ14 keys that do nothing in a sequence say so',
  'af2N.click(),af2N.focus();return}}',
  'af2N.click(),af2N.focus();return}}if(Ut&&!O&&!H.altKey&&!H.shiftKey){const af2k=H.key.toLowerCase();if(Z&&["a","c","x","v","d"].includes(af2k)&&!String(getSelection()||"").trim()){H.preventDefault();window.parent.afSeqKeys?.say("ctrl");return}if(!Z&&!af2W&&["a","t","b","p","g","f"].includes(af2k)){window.parent.afSeqKeys?.say("key");return}}');
window.afSeqKeys = { fill: fillSequenceSheet, say: kind => notify(SEQ_KEY_TEXT[kind]()) };
