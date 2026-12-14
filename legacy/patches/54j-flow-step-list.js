/**
 * @patch FQ9
 * @title 流程圖：右側面板加「步驟清單」，只用鍵盤也能選取既有的步驟（選取後可直接改名、移動、刪除）；畫布不再標成 application
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ9 (flowchart audit 2026-12-14; user: A): nothing on the canvas could take the focus, so from the keyboard an
 * existing step could not be selected (after Delete and Ctrl+Z the selection was gone too: only Ctrl+A was left), and a
 * screen reader read the canvas (svg role=application) as one run of text 「Y N Y N 上電開始…」.
 * Now the panel shown when nothing is selected lists the steps (in the chart's order; pictures left out) as buttons:
 * one selects the step, brings it into view (as 下一步 does) and hands the keyboard to the canvas, so Enter renames it,
 * the arrows move it, Tab adds the next one and Delete deletes it. The canvas is a group named 「流程圖畫布」 that points
 * to the list. */
frameSrcFix('af2-flow-frame', 'FQ9 the step list',
  U('children:r("連線","Links")})]})]}),(0,c.jsxs)("div",{className:"fl-field",children:['),
  U('children:r("連線","Links")})]})]}),(0,c.jsxs)("div",{className:"fl-field af2-steps",children:[(0,c.jsx)("span",{id:"af2StepsLabel",children:r("步驟清單","Steps")}),o.nodes.some(l=>l.type!=="image")?(0,c.jsx)("ul",{className:"fl-lanes af2-step-list","aria-labelledby":"af2StepsLabel",children:o.nodes.filter(l=>l.type!=="image").map(l=>(0,c.jsx)("li",{children:(0,c.jsx)("button",{type:"button",onClick:()=>{f({nodes:[l.id],edge:null,lane:null}),uc(l),requestAnimationFrame(()=>{document.activeElement?.blur?.(),window.afFlowIme?.sync?.()})},children:(l.text||"").split("\\n")[0]||r(F[l.type].zh,F[l.type].en)})},l.id))}):(0,c.jsx)("p",{className:"fl-muted",children:r("還沒有步驟。","No steps yet.")})]}),(0,c.jsxs)("div",{className:"fl-field",children:['));
frameSrcFix('af2-flow-frame', 'FQ9 the canvas is a named group',
  U('role:"application","aria-label":r("流程圖畫布","Flowchart canvas")'),
  U('role:"group","aria-label":r("流程圖畫布：用右側的「步驟清單」以鍵盤選取步驟","Flowchart canvas: pick a step with the keyboard in the Steps list on the right")'));
function flowStepListInstall(w) {
  const d = w.document;
  if (!d?.head || d.getElementById('af2StepListCss')) return;
  const css = d.createElement('style'); css.id = 'af2StepListCss';
  css.textContent = '.af2-step-list{max-height:260px;overflow:auto}.af2-step-list button{text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}';
  d.head.append(css);
}
FLOW_FRAME_INSTALLS.push(flowStepListInstall);
