/**
 * @patch LM10
 * @title 選取 LCD 模組時，屬性面板標題的類型顯示「LCD 模組」而不是「電路符號」
 * @layer shell
 * @anchor selected .af2-insp-head .af2-insp-kind
 */
// The shell names every library symbol "電路符號"; the LCD module is one too (afSym 'lcd'). CSS only, as S1: a body class
// hides the shell's kind text and shows ours, so the React node is never touched.
function syncLcdHead() { const n = blockDesign() && selection?.type === 'node' ? model.nodes.find(x => x.id === selection.id) : null, on = !!n?.afLcd; document.body.classList.toggle('v2f-lcd-head', on); if (on) document.body.style.setProperty('--v2f-lcd-kind', JSON.stringify(tr('LCD 模組', 'LCD module'))); }
if (typeof afSettle === 'function') afSettle(1065, syncLcdHead);
afRenderLayers[afRenderLayers.length] = function lcdHeadLayer(next, ...a) { const r = next(...a); syncLcdHead(); return r; };
{ const css = document.createElement('style'); css.textContent = 'body.v2f-lcd-head .af2-insp-kind{font-size:0!important}body.v2f-lcd-head .af2-insp-kind::after{content:var(--v2f-lcd-kind);font-size:11.5px}'; document.head.append(css); }
window.afLcdHead = syncLcdHead;
