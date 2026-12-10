/**
 * @patch VS7a
 * @title 起始畫面文字尺寸對齊字級表（12／14／15／24 px）：標題、品牌字、步驟、設計類型、範本、小工具
 * @layer shell
 * @anchor start .af2-start-form h1
 * @anchor start .af2-start-top .af2-wordmark
 * @anchor start .af2-step h2
 * @anchor start .af2-type-text strong
 * @anchor start .af2-choice-text strong
 * @anchor start .af2-tools-home h2
 * @anchor start .af2-tool-tile-text strong
 */
// The VS7 audit (2026-12-10) found the start screen still on half-pixel and in-between sizes (21, 23, 13.5, 14.5,
// 12.5 px); U9 only covered the editor. Same approach as U9 (82-type-scale.js): the shell CSS has no source, so the
// sizes move to the scale here: 24 (page title, wordmark), 15 (design-type names, DESIGN.md "Title"), 14 (step titles,
// template and tool names), 12 (descriptions). The title rule is doubled: the shell sets 21px!important later in the page.
{const css=document.createElement('style');css.textContent='.af2-start-form.af2-start-form h1,.af2-start-top .af2-wordmark{font-size:24px!important}.af2-step h2,.af2-tools-home h2,.af2-choice-text strong,.af2-tool-tile-text strong{font-size:14px!important}.af2-type-text strong{font-size:15px!important}.af2-type-text small,.af2-tool-tile-text small{font-size:12px!important}';document.head.append(css)}
