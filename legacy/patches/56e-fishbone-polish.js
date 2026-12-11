/**
 * @patch IS4
 * @title 魚骨圖的圖示與說明：應用列設計名稱、設計選單、狀態列用魚骨圖示（選單另註「魚骨圖」）；快速鍵清單多一節「魚骨圖」；在魚骨圖編輯器按 ? 也會開快速鍵清單
 * @layer shell
 * @anchor editor .af2-crumbs .af2-design-trigger .af2-kind-dot
 * @anchor keys [role=dialog].af2-keys .af2-keys-grid section dl
 */
/* IS4 (2026-12-09). The shell draws a kind icon for each design from its own list of types; a fishbone fell back to the
 * block icon. Where the shell marks the kind (data-kind="fishbone": the design name in the top bar, the status bar)
 * the icon is replaced in CSS, so a re-render keeps it. The design menu marks no kind, but lists the designs in
 * project order: its items get the fishbone icon and the hint 魚骨圖 by position. The shortcut sheet (?) gets a section
 * 魚骨圖 with the editor's keys (section > dl > .af2-keys-row, as S4 adds its rows), first when the sheet is opened from a
 * fishbone design; ? pressed in the fishbone editor
 * (an iframe) reaches the shell through afFishHost.showKeys (56c is engine-side; the page calls it). */
const FISH_MASK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2 12h16'/%3E%3Cpath d='M18 8.5 22 12l-4 3.5z'/%3E%3Cpath d='M6 12 4 8M10 12 8 8M14 12l-2-4M6 12l-2 4M10 12l-2 4M14 12l-2 4'/%3E%3C/svg%3E\")";
{
  const css = document.createElement('style');
  css.textContent = `.af2-kind-dot[data-kind="fishbone"]>svg,.af2-status-kind[data-kind="fishbone"]>svg{display:none}
.af2-kind-dot[data-kind="fishbone"]::before,.af2-status-kind[data-kind="fishbone"]::before{content:"";display:inline-block;width:1em;height:1em;background:currentColor;-webkit-mask:${FISH_MASK} center/contain no-repeat;mask:${FISH_MASK} center/contain no-repeat;vertical-align:-.125em}
.af2-status-kind[data-kind="fishbone"]::before{margin-right:4px}`;
  document.head.append(css);
}
// the design menu: fishbone designs by position
function fishMenu(menu) {
  const items = [...menu.querySelectorAll('[role=menuitemradio]')];
  if (typeof designs === 'undefined' || items.length !== designs.length) return;
  items.forEach((b, i) => {
    if (designs[i]?.type !== 'fishbone') return;
    const icon = b.querySelector('.af2-menu-icon');
    if (icon && !icon.querySelector('.v2f-fish-icon')) icon.innerHTML = FISH_ICON.replace('<svg ', '<svg class="v2f-fish-icon" ');
    const hint = b.querySelector('.af2-menu-hint');
    if (hint && !hint.querySelector('svg') && hint.textContent !== tr('魚骨圖', 'Fishbone')) hint.textContent = tr('魚骨圖', 'Fishbone');
  });
}
// the shortcut sheet: the fishbone editor's keys
function fishKeys(sheet) {
  const grid = sheet.querySelector('.af2-keys-grid');
  if (!grid || grid.querySelector('.v2f-keys-fish')) return;
  const sec = document.createElement('section'); sec.className = 'v2f-keys-section v2f-keys-fish';
  const h = document.createElement('h3'); h.textContent = tr('魚骨圖', 'Fishbone');
  const dl = document.createElement('dl');
  dl.append(
    keyRow(['Enter'], tr('在同一分類新增下一個原因（選取原因或分類時）', 'Add the next cause to the category (a cause or category selected)')),
    keyRow(['Del'], tr('刪除選取的原因', 'Delete the selected cause')),
    keyRow(['Esc'], tr('離開輸入框；再按一次取消選取', 'Leave the field; again to clear the selection')),
    keyRow(['Ctrl', 'Z'], tr('復原（魚骨圖自己的紀錄）', 'Undo (the fishbone\'s own history)')),
    keyRow(['Ctrl', 'Y'], tr('重做', 'Redo')),
    keyRow(['Ctrl', 'S'], tr('儲存專案', 'Save the project')));
  sec.append(h, dl);
  // opened from a fishbone design, its keys come first; otherwise after the flowchart's
  const flow = [...grid.querySelectorAll('section')].find(x => /^(流程圖|Flowchart)$/.test(x.querySelector('h3')?.textContent.trim() || ''));
  if (fishActive()) grid.prepend(sec); else if (flow) flow.after(sec); else grid.append(sec);
}
new MutationObserver(() => {
  const menu = document.querySelector('[role=menu].af2-menu');
  if (menu && menu.querySelector('[role=menuitemradio]')) fishMenu(menu);
  const sheet = document.querySelector('[role=dialog].af2-keys');
  if (sheet) fishKeys(sheet);
}).observe(document.body, { childList: true, subtree: true });
window.afFishPolish = { menu: fishMenu, keys: fishKeys };
