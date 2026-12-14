/**
 * @patch FQ31
 * @title 流程圖：開啟或新建流程圖後，專案資料立即與編輯器顯示的版面一致（範本存的是畫面上的版面、空白圖第一次存檔就有線條預設）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ31 (flowchart audit 2026-12-14): the editor shows a design after its own cleaning (the template after its layout
 * fixes, a blank chart with its line defaults, steps grown to their text by FQ26), but the project kept what the shell
 * had put there until the first edit: saving a new template at once saved the older layout (n3 160 wide at y 260, the
 * screen showed 180 at y 200), a blank chart saved without lineDefault the first time and with it the second time.
 * After every load into the editor (a new design, a design switch, the first frame load) the editor's document is now
 * written back to the project through the editor host (afFlowHost.change, the path every edit takes), without marking
 * the project changed when it was not. An untitled chart keeps its empty title, so the shown 「未命名流程圖」 still
 * follows the language. */
function flowSyncModel(doc, id) {
  try {
    if (!doc || id !== activeDesignId || currentDesign()?.type !== 'flowchart' || !window.afFlowHost?.change) return false;
    const before = JSON.stringify(model.flowchart ?? null);
    const untitled = !String(model.flowchart?.title || '').trim() && /^(未命名流程圖|Untitled flowchart)$/.test(doc.title || '');
    const was = projectMeta.dirty, state = document.getElementById('projectSaveState'), text = state?.textContent;
    window.afFlowHost.change(untitled ? { ...doc, title: '' } : doc, id);
    if (!was) { projectMeta.dirty = false; if (state && state.textContent !== text) state.textContent = text; }
    return JSON.stringify(model.flowchart ?? null) !== before;
  } catch { return false; }
}
window.afFlowSync = flowSyncModel;
// the first document of a new editor frame (later documents come through afFlowApi.load, below)
FLOW_FRAME_INSTALLS.push(w => {
  const go = n => { try { if (w.__flow) flowSyncModel(w.__flow.doc(), activeDesignId); else if (n) w.setTimeout(() => go(n - 1), 50); } catch { /* the frame is gone */ } };
  w.setTimeout(() => go(40), 0);
});
frameSrcFix('af2-flow-frame', 'FQ31 a loaded design is written back to the project',
  'Xa(g),h(L=>L+1),setTimeout(()=>Sr(g),0)},undo:Z2',
  'Xa(g),h(L=>L+1),setTimeout(()=>Sr(g),0),setTimeout(()=>{try{window.parent.afFlowSync?.(d.current,l)}catch{}},0)},undo:Z2');
