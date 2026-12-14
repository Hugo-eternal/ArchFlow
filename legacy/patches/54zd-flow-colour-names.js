/**
 * @patch FQ37
 * @title 流程圖：步驟顏色的名稱（提示與螢幕閱讀器）改為中英翻譯，與連線顏色一致
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ37 (flowchart audit 2026-12-14): the step colour swatches were named slate, teal, blue … in lower-case English in both
 * languages (their tooltip and their accessible name), where the line colours have translated names (Ro). The step
 * colours now have a table of their own beside Ro, used by both swatch rows (one step, several steps). */
frameSrcFix('af2-flow-frame', 'FQ37 step colour names table',
  'Ro={slate:',
  U('Af2C={slate:["灰藍","Slate"],teal:["青綠","Teal"],blue:["藍","Blue"],amber:["琥珀","Amber"],rose:["紅","Red"],violet:["紫","Violet"]},Ro={slate:'));
frameSrcFix('af2-flow-frame', 'FQ37 one step: colour names translated',
  U('title:l==="auto"?r("依圖形自動","Automatic"):l,"aria-label":l==="auto"?r("依圖形自動","Automatic"):l,'),
  U('title:l==="auto"?r("依圖形自動","Automatic"):r(...Af2C[l]||[l,l]),"aria-label":l==="auto"?r("依圖形自動","Automatic"):r(...Af2C[l]||[l,l]),'));
frameSrcFix('af2-flow-frame', 'FQ37 several steps: colour names translated',
  'let u=l==="auto"?rr.slate:rr[l];return(0,c.jsx)("button",{type:"button","aria-label":l,',
  U('let u=l==="auto"?rr.slate:rr[l],af2n=l==="auto"?r("依圖形自動","Automatic"):r(...Af2C[l]||[l,l]);return(0,c.jsx)("button",{type:"button","aria-label":af2n,title:af2n,'));
