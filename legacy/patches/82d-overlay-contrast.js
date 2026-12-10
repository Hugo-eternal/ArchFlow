/**
 * @patch VS13
 * @title 元件庫方塊說明與底部提示改用 muted-ink（#6B7C8F 4.1–4.3:1 → #5F6C77 約 4.8:1）
 * @layer shell
 * @anchor editor [data-cmd=parts]
 */
// VS13 (overlay audit 2026-12-10): the parts library's tile descriptions (11 px on #EEF3F8) and its footer hint used
// #6B7C8F, 4.1–4.3:1. DESIGN.md's lightest text grey on tinted backgrounds is muted-ink (VS7c). The shell CSS has no
// source, so the colour is set here; the engine-side texts of the same audit (templates dialog, grid info) were
// changed in place.
{const css=document.createElement('style');css.textContent='.af2-tile small,.af2-parts-foot{color:#5F6C77!important}';document.head.append(css)}
