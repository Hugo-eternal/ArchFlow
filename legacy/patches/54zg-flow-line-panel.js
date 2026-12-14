/**
 * @patch FQ40
 * @title 流程圖連線面板：窄畫面時「標準」不再斷成兩行；「線型」選項群組有名稱
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ40 (flowchart audit 2026-12-14): at 1024 px the link panel's 粗細 row broke 「標準」 over two lines, and the 線型
 * radio group (實線／虛線) had no name for a screen reader (粗細 and 線條顏色 had theirs). */
frameSrcFix('af2-flow-frame', 'FQ40 the line style group is named',
  U('children:r("線型","Line")}),(0,c.jsxs)("div",{className:"fl-seg",role:"radiogroup",children:'),
  U('children:r("線型","Line")}),(0,c.jsxs)("div",{className:"fl-seg",role:"radiogroup","aria-label":r("線型","Line"),children:'));
FLOW_FRAME_INSTALLS.push(w => {
  const d = w.document;
  if (!d?.head || d.getElementById('v2fFlowSeg')) return;
  const css = d.createElement('style'); css.id = 'v2fFlowSeg';
  css.textContent = '.fl-seg button{white-space:nowrap}';
  d.head.append(css);
});
