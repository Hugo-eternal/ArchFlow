/**
 * @patch VS10
 * @title 應用列太擠時先縮搜尋框、再縮專案名稱與設計名稱；英文版按鈕文字較長，存檔狀態文字 1440 px、按鈕文字 1340 px 起收起（中文都是 1100 px）
 * @layer shell
 * @anchor editor .af2-appbar .af2-crumbs
 * @anchor editor .af2-appbar .af2-search
 */
// VS10 (English UI audit 2026-12-10): with the longer English button labels the app bar is about 70 px too wide at
// 1440 px, and flexbox shares the shrink by width, so the short project and design names were cut ("New pr…",
// "Starter block ⋯") while the search box kept most of its width. The search box's text already ends in an ellipsis,
// so it now takes the shrink first (a much larger flex-shrink) down to 150 px from 1241 px (icon, a few characters
// and Ctrl K, which no longer wraps; the shell's own 120 px minimum is overridden to 0 later in its CSS), and below
// 1241 px the shell shows only the 32 px icon; the names only shrink after that, so a very long name still cannot push the bar off screen (AU8, narrow-window E2E).
{const css=document.createElement('style');css.textContent='@media (min-width:1241px){.af2-appbar .af2-search{flex-shrink:1000;min-width:150px}.af2-appbar .af2-search-keys{flex-shrink:0}}'
 + '@media (max-width:1440px){html[lang=en] .af2-save-text{display:none}}'
 + '@media (max-width:1340px){html[lang=en] .af2-actions .af2-btn.ghost span{display:none}html[lang=en] .af2-actions .af2-btn.ghost{padding:0 8px!important}}';document.head.append(css)}
