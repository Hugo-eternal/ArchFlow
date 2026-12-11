/**
 * @patch VS15
 * @title Pattern Generator 分組標題的數量改用 muted-ink（#8193A6 3.2:1 → #5F6C77 約 5.6:1）
 * @layer shell
 * @anchor tool .af2-tool-scrim:not([hidden]) [role=dialog]
 */
// VS15 (tool-window audit 2026-12-10): the count after each group title in Pattern Generator ("3 個圖樣" at 12 px on
// white) used the tool's faint grey #8193A6, 3.2:1. It is text, so it takes DESIGN.md's muted-ink. The tool's page is
// in the shell's srcdoc source, so the rule is fixed as its iframe is inserted (hook below).
// The tool windows keep their own type scale (12.5 / 22 / 30 px…): they are separate mini-apps, recorded in the plan.
frameSrcFix('pattern-tool', 'VS15 group count contrast', '.grp>summary .n{margin-left:auto;font-weight:400;color:#8193A6;font-size:12px}',
  '.grp>summary .n{margin-left:auto;font-weight:400;color:#5F6C77;font-size:12px}');
// apply the fix as the Pattern Generator's iframe is inserted, before its page runs (as 39c does for the editors);
// the hook was in 55-edid-hex-import.js until TL1 moved the EDID Generator's page to legacy/tools/edid.html
const TOOL_FRAME_FIX = { 'Pattern Generator': 'pattern-tool' };
function toolFrameFix(f) {
  if (!f || f.dataset.v2fFix) return;
  f.dataset.v2fFix = '1';
  const src = f.getAttribute('srcdoc'), fixed = src == null ? src : applyFrameSrcFixes(TOOL_FRAME_FIX[f.title], src);
  if (src != null && fixed !== src) f.srcdoc = fixed;
}
const TOOL_FRAME_SEL = Object.keys(TOOL_FRAME_FIX).map(t => `iframe.af2-tool-frame[title="${t}"]`).join(',');
new MutationObserver(() => { for (const f of document.querySelectorAll(TOOL_FRAME_SEL)) toolFrameFix(f); }).observe(document.body, { childList: true, subtree: true });
