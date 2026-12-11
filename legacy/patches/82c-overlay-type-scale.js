/**
 * @patch VS12
 * @title 選單、指令面板、快速鍵表、元件庫的文字尺寸對齊字級表（11.5／13.5／16／12.5 px → 12／13／15／13 px）
 * @layer shell
 * @anchor menu .af2-menu-head
 * @anchor keys .af2-sheet-head h2
 * @anchor editor .af2-appbar .af2-search
 * @anchor editor [data-cmd=parts]
 */
// VS12 (overlay audit 2026-12-10): the type-scale E2E covered the editor at rest; the menus and dialogs opened from it
// still used in-between sizes: menu and command-palette section heads 11.5 px, palette rows 13.5 px, the shortcut sheet
// title 16 px, the parts library tile names 12.5 px. Same approach as U9 (82-type-scale.js): 12 (section heads,
// DESIGN.md "Label"), 13 (rows and names, "Body"), 15 (sheet title, "Title").
{const css=document.createElement('style');css.textContent='.af2-menu-head,.af2-pal-sec{font-size:12px!important}.af2-pal-row,.af2-pal-empty,.af2-tile b{font-size:13px!important}.af2-sheet-head h2{font-size:15px!important}';document.head.append(css)}
