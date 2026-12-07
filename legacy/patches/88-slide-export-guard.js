/**
 * @patch FB2
 * @title 實際大小的投影片框外有方塊時，按「匯出檔案」先提醒：只匯出框內／改匯出整張圖／取消（原本靜默裁掉）
 * @layer engine
 */
// The export dialog's "Slide frame" page exports only what is inside a fixed (actual-size) frame. Blocks left outside
// used to disappear from the file without a word (the canvas tag says so, but not the dialog). Now the export waits
// for a choice in the dialog itself. Fit-to-content frames never cut anything, so they are not checked.
function slideGuardCount() {
  const o = document.getElementById('v2fSlideOpt'), c = slideConf();
  if (!o || !o.selected || !c.on || c.fit || !blockDesign()) return 0;
  const r = drawSlide(); return r?.outside || 0;
}
let slideGuardPass = false;
function slideGuardClose() { document.getElementById('v2fSlideGuard')?.remove(); }
function slideGuardGo(wholeDrawing) {
  slideGuardClose();
  if (wholeDrawing) { const page = document.getElementById('exportPage'), other = [...(page?.options || [])].find(o => o.id !== 'v2fSlideOpt'); // by element: the slide option can have the same value (16:9 = 2560x1440)
    if (other) { other.selected = true; page.dispatchEvent(new Event('change', { bubbles: true })); } }
  slideGuardPass = true; try { document.getElementById('doExport')?.click(); } finally { slideGuardPass = false; }
}
function slideGuardAsk(n) {
  slideGuardClose(); const btn = document.getElementById('doExport'); if (!btn) return;
  const box = document.createElement('div'); box.id = 'v2fSlideGuard'; box.className = 'v2f-guard'; box.setAttribute('role', 'alertdialog');
  const msg = document.createElement('p'); msg.id = 'v2fSlideGuardMsg';
  msg.textContent = tr(`投影片框外有 ${n} 個方塊，只匯出框內會少掉它們。`, `${n} block${n > 1 ? 's are' : ' is'} outside the slide frame and will be left out if only the frame is exported.`);
  box.setAttribute('aria-labelledby', msg.id);
  const acts = document.createElement('div'); acts.className = 'v2f-guard-acts';
  const mk = (text, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (cls) b.className = cls; b.onclick = fn; acts.append(b); return b; };
  const whole = mk(tr('改匯出整張圖', 'Export the whole drawing'), 'primary', () => slideGuardGo(true));
  mk(tr('仍只匯出框內', 'Export the frame only'), '', () => slideGuardGo(false));
  mk(tr('取消', 'Cancel'), '', () => { slideGuardClose(); btn.focus(); });
  box.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); slideGuardClose(); btn.focus(); } });
  box.append(msg, acts); btn.before(box); whole.focus();
}
document.addEventListener('click', ev => {
  if (slideGuardPass || !ev.target.closest?.('#doExport')) return;
  const n = slideGuardCount(); if (!n) { slideGuardClose(); return; }
  ev.preventDefault(); ev.stopImmediatePropagation(); slideGuardAsk(n);
}, true);
// the question goes away when the page, the format or the dialog changes
document.addEventListener('change', ev => { if (ev.target.closest?.('#exportDialog select')) slideGuardClose(); }, true);
document.getElementById('exportDialog')?.addEventListener('close', slideGuardClose);
{ const css = document.createElement('style'); css.textContent =
  '.v2f-guard{flex-basis:100%;margin:4px 0 8px;padding:10px 12px;border:1px solid #F0DDAE;border-radius:8px;background:#FFF4DC;color:#5C4000;font-size:13px;line-height:1.5}' +
  '.v2f-guard p{margin:0 0 8px}.v2f-guard-acts{display:flex;gap:6px;flex-wrap:wrap}';
  document.head.append(css); }
window.afSlideGuard = { count: slideGuardCount, ask: slideGuardAsk };
