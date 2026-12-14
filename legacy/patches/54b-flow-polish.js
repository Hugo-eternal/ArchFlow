/**
 * @patch CR4
 * @title 流程圖編輯器與殼層一致：工具列主要動作（整理版面、插入圖片、分欄）在左，復原／重做改為圖示放在後面；選取框、＋把手、拖曳連線與改名框由亮藍改為藍曬圖墨色 #1E4A73
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* CR4 (新功能評審 P1, 2026-12-09): the flowchart editor (a bundle without source, in its own frame) looked like another
 * app next to the shell. Its toolbar began with 復原 / 重做 as text buttons; the shell's begins with the main actions and
 * shows undo and redo as icons after them. Its selection, the ＋ handles, the rubber-band connection and the rename box
 * were bright blue #2563EB, where the rest of ArchFlow selects in blueprint ink #1E4A73.
 * Only CSS is added to the editor page (FLOW_FRAME_INSTALLS, 53): flex `order` moves undo, redo and the separator after
 * the main buttons (found by their title, in both languages), their labels stay for screen readers but are hidden; the
 * SVG colours are presentation attributes, which CSS overrides by attribute value. Exported pictures carry none of
 * these (they are the editor's UI layer). */
const FLOW_POLISH_CSS = `
.fl-bar>.fl-sep{order:1}
.fl-bar>.fl-btn:is([title="復原"],[title="Undo"],[title="重做"],[title="Redo"]){order:2;width:32px;padding:0;justify-content:center}
.fl-bar>.fl-btn:is([title="復原"],[title="Undo"],[title="重做"],[title="Redo"])>span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.fl-bar>.fl-btn:is([title="重做"],[title="Redo"]){margin-right:12px}
.fl-bar>.fl-btn:is([title="重做"],[title="Redo"])::after{content:"";position:absolute;right:-7px;top:6px;bottom:6px;width:1px;background:#E1E7EE}
.fl-bar>:is(.fl-menu-wrap,.fl-grow){order:3}
[stroke="#2563EB"]{stroke:#1E4A73}
[fill="#2563EB"]{fill:#1E4A73}
[stroke="rgba(37,99,235,.28)"]{stroke:rgba(30,74,115,.28)}
[fill="rgba(37,99,235,.06)"]{fill:rgba(30,74,115,.06)}
[fill="rgba(37,99,235,.08)"]{fill:rgba(30,74,115,.08)}
.fl-handle:hover circle:nth-child(2){fill:#163A5C}
.fl-edit{border-color:#1E4A73;box-shadow:0 0 0 4px rgba(30,74,115,.14)}`;
function flowPolishInstall(w) {
  const d = w.document;
  if (!d?.head || d.getElementById('v2fFlowPolish')) return;
  const css = d.createElement('style');
  css.id = 'v2fFlowPolish';
  css.textContent = FLOW_POLISH_CSS;
  d.head.append(css);
}
FLOW_FRAME_INSTALLS.push(flowPolishInstall);
