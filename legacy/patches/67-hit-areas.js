/**
 * @patch FB7h
 * @title 接點與方塊縮放把手的點擊範圍在螢幕上至少 16 px（縮小畫面時不再難點）
 * @layer engine
 */
// The pin hit circle was 22 diagram px (about 11 screen px at 50 % zoom) and the resize corner about 9 x 14. Both
// are sized in diagram px inside the zoomed world, so applyCamera (L290) now publishes the zoom as --af-z and the
// hit areas grow when zoomed out: at least 16 screen px, never below their old size, at most 40 diagram px so that
// neighbouring pins stay apart.
{ const css = document.createElement('style'); css.textContent =
  '#world .port::after{width:clamp(22px,calc(16px / var(--af-z,1)),40px);height:clamp(22px,calc(16px / var(--af-z,1)),40px)}' +
  '#world .resize::after{content:"";position:absolute;left:50%;top:50%;width:clamp(16px,calc(16px / var(--af-z,1)),40px);height:clamp(16px,calc(16px / var(--af-z,1)),40px);transform:translate(-50%,-50%)}' +
  // LB1 (user 2026-12-15: library blocks could not be resized): a pin near the bottom of the right side (MCU GPIO at
  // 80 %, PMIC, SoC) put its larger hit circle (z-index 12) over the resize corner (9), so dragging the corner pulled a
  // wire instead; the corner is drawn above the pins, which keep the rest of their circle
  '#world .block>.resize{z-index:13}';
  document.head.append(css); }
