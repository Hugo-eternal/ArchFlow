/**
 * @patch FQ32
 * @title 流程圖匯出檔名與其他設計一致：「專案 - 設計.png／.svg／.mmd／.flow.json」
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ32 (flowchart audit 2026-12-14; as PQ25): the flowchart named its files after the design only
 * (「LCD 面板上電流程.png」) where every other design gives 「專案 - 設計」. The name now comes from the engine's
 * afDownloadBase (M7／B15: project - design, characters file systems refuse replaced), as the power-sequence editor's
 * (PQ25); the editor's own rule stays for a page without the engine. */
frameSrcFix('af2-flow-frame', 'FQ32 file names as the other designs',
  '$o=()=>(Bt&&Bt.title()||d.current.title||"flowchart")',
  '$o=()=>((()=>{try{return Bt&&window.parent.afDownloadBase?.()}catch{return""}})()||Bt&&Bt.title()||d.current.title||"flowchart")');
