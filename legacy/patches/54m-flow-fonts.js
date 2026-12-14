/**
 * @patch FQ12
 * @title 流程圖：編輯器與匯出改用 App 內嵌的 Source Han Sans TC（換行與寬度不再依電腦而異）；SVG 下載內嵌字型並加 <title>，PNG 也帶字型；匯出的圖是 role=img
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ12 (flowchart audit 2026-12-14; user: A, as PQ22): the flowchart editor measured and drew its text with
 * "Noto Sans TC", Microsoft JhengHei, PingFang TC … and never used the Source Han Sans TC the app embeds (its face in
 * the frame stayed unloaded), so a label 239.9 px wide here was 229.7 px with the embedded font: line breaks and the
 * heights saved with a step depended on the computer. The SVG export named those fonts without carrying them, had no
 * <title>, and its root was still the canvas (role group, 「流程圖畫布…」).
 * Now the editor's font list (de, used to measure and in the SVG) and its page start with Source Han Sans TC, then
 * Noto Sans TC, PingFang TC, Microsoft JhengHei (the order of the other designs, SQ17); the frame loads the weights it
 * uses and redraws once they are in. The SVG download goes through the app's afSvgDownload (the fonts when 「SVG 內嵌
 * 字型」 is on, the default, and the <title> 專案 - 設計 of AU14), the PNG is drawn from the SVG with its fonts (54), and
 * the exported root is role="img" (its name is the <title>). Text already measured keeps its saved height. */
const FLOW_FONTS = '"Source Han Sans TC","Noto Sans TC","PingFang TC","Microsoft JhengHei","Segoe UI",system-ui,sans-serif';
frameSrcFix('af2-flow-frame', 'FQ12 measure and draw with the embedded font',
  'de=\'"Noto Sans TC","Microsoft JhengHei","PingFang TC","Segoe UI",system-ui,sans-serif\'',
  'de=\'' + FLOW_FONTS + '\'');
frameSrcFix('af2-flow-frame', 'FQ12 the page uses the embedded font',
  'body{font-family:"Noto Sans TC","Microsoft JhengHei","PingFang TC","Segoe UI",system-ui,sans-serif;',
  'body{font-family:' + FLOW_FONTS + ';');
frameSrcFix('af2-flow-frame', 'FQ12 a redraw for the fonts',
  'setCam:M,pics:()=>bt,', 'setCam:M,redraw:()=>h(af2v=>af2v+1),pics:()=>bt,');
frameSrcFix('af2-flow-frame', 'FQ12 the exported root is an image',
  'serializeToString(g).replace(/[\\0-\\b\\v\\f\\x0e-\\x1f\\ufffe\\uffff]/g,"")',
  'serializeToString(g).replace(/[\\0-\\b\\v\\f\\x0e-\\x1f\\ufffe\\uffff]/g,"").replace(/^<svg role="[^"]*" aria-label="[^"]*"/,\'<svg role="img"\')');
function flowFontsInstall(w) {
  const fonts = w.document?.fonts; if (!fonts?.load) return;
  Promise.all([400, 500, 600, 700].map(x => fonts.load(`${x} 13px "Source Han Sans TC"`).catch(() => null)))
    .then(() => w.__flow?.redraw?.()).catch(() => {});
}
FLOW_FRAME_INSTALLS.push(flowFontsInstall);
