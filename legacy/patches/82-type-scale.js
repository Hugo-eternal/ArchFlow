/**
 * @patch U9
 * @title 殼層文字尺寸對齊字級表（11／12／13／15 px）：版本、快速鍵、屬性面板標題
 * @layer shell
 * @anchor editor .af2-ver
 * @anchor editor .af2-insp-kind
 * @anchor editor .af2-insp-hint
 * @anchor selected .af2-insp-name
 * @anchor selected .af2-sb-btn.has-label
 */
// The UI review counted 15 font sizes in the editor (10–24 px, with 10.5, 11.5, 12.5, 13.5, 14.5 in between).
// Engine rules were changed in place (L-numbers in docs/v2-fix-plan.md U9); the shell CSS has no source, so its
// half-pixel sizes move to the scale here: 11 (badges, keys), 12 (hints, kinds, tips, selection-bar labels), 13 (names), 15 (titles).
{const css=document.createElement('style');css.textContent='.af2-ver,.af2-kbd{font-size:11px!important}.af2-insp-kind,.af2-insp-hint{font-size:12px!important}.af2-design-name{font-size:13px!important}.af2-insp-name{font-size:15px!important}.af2-tips li,.af2-sb-btn.has-label span{font-size:12px!important}.af2-slash{font-size:18px!important}';document.head.append(css)}
