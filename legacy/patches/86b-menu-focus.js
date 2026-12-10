/**
 * @patch VS25
 * @title 用鍵盤開啟「切換設計」選單時，焦點進入第一個項目（方向鍵、Esc 才有作用）
 * @layer shell
 * @anchor editor .af2-crumbs .af2-design-trigger[aria-haspopup=menu]
 */
/* VS25 keyboard audit (2026-12-10): Enter (or ArrowDown) on the design switcher opened the menu but the focus stayed on
 * the trigger, so ArrowDown/ArrowUp did nothing and Esc did not close it (the menu's own key handler only runs with
 * the focus inside it; its items are tabindex -1, so Tab skipped past them). The shell's menu component means to
 * focus the first item when it opens, but it does so in an effect that runs before the menu element is rendered (the
 * menu waits one render for its position), so it finds nothing. Here: when a shell menu appears while its trigger
 * (aria-controls) has the focus, move the focus to its first enabled item, as the component intends; the component's
 * own handler then takes over (arrows, Home/End, Esc back to the trigger, Tab closes). */
function menuFocusFirst(menu) {
  if (!menu.id || menu.dataset.state !== 'open' || menu.contains(document.activeElement)) return;
  const trigger = document.activeElement;
  if (!trigger || trigger.getAttribute('aria-controls') !== menu.id) return;
  menu.querySelector('[role^=menuitem]:not([aria-disabled=true])')?.focus({ preventScroll: true });
}
new MutationObserver(recs => {
  for (const r of recs) for (const n of r.addedNodes)
    if (n.nodeType === 1 && n.matches('.af2-menu[role=menu]')) menuFocusFirst(n);
}).observe(document.body, { childList: true, subtree: true });   // the menu renders next to its trigger, not under <body>
window.afMenuFocusFirst = menuFocusFirst;
