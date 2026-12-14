/**
 * @patch AQ38
 * @title 範本或檔案開啟時若因可讀縮放（75%）有內容在畫面外，畫布上方提示「還有內容在畫面外」＋「適合畫面」
 * @layer engine
 */
// AQ38 (user 2026-12-13: B): a design opens at a readable zoom (AD6, fitReadable: at least 75 %), so in a 1024-wide
// window the car template's right-hand blocks start off screen with nothing saying so. The readable zoom stays; when it
// leaves content outside the view, a note at the top left of the canvas (under the wire legend) says so, with 「適合畫面」 (the same as F). It goes away
// at the first pan, zoom or fit, when closed, or when another design opens. Display only.
function offscreenBounds() {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  const add = (x, y, w, h) => { l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + w); b = Math.max(b, y + h); };
  for (const n of model.nodes) { const s = size(n); add(n.x, n.y, s.w, s.h); }
  for (const f of model.afFrames || []) add(f.x, f.y, f.w, f.h);
  return r > l ? { l, t, r, b } : null;
}
function offscreenAfterOpen() {
  const v = document.getElementById('view'), B = offscreenBounds();
  if (!v || !B || !blockDesign()) return offscreenHide();
  const px = (x) => x * camera.z + camera.x, py = (y) => y * camera.z + camera.y;
  const out = px(B.l) < -2 || py(B.t) < -2 || px(B.r) > v.clientWidth + 2 || py(B.b) > v.clientHeight + 2;
  if (!out) return offscreenHide();
  let el = document.getElementById('v2fOffscreen');
  if (!el) {
    el = document.createElement('div'); el.id = 'v2fOffscreen'; el.className = 'v2f-offscreen'; el.setAttribute('role', 'status');
    const msg = document.createElement('span'), fitBtn = document.createElement('button'), close = document.createElement('button');
    msg.className = 'v2f-offscreen-msg'; fitBtn.type = 'button'; fitBtn.className = 'v2f-offscreen-fit'; close.type = 'button'; close.className = 'v2f-offscreen-close';
    fitBtn.onclick = () => { offscreenHide(); document.getElementById('fit')?.click(); };
    close.onclick = () => offscreenHide(); close.textContent = '✕';
    el.append(msg, fitBtn, close); v.append(el);
  }
  el.querySelector('.v2f-offscreen-msg').textContent = tr('還有內容在畫面外', 'Some of the diagram is outside the view');
  el.querySelector('.v2f-offscreen-fit').textContent = tr('適合畫面', 'Fit to screen');
  el.querySelector('.v2f-offscreen-close').setAttribute('aria-label', tr('關閉提示', 'Close'));
  // just under the wire legend (70-wire-legend.js, top-left), so neither covers the other
  const lg = document.getElementById('v2fLegend');
  el.style.top = (lg && lg.offsetHeight ? lg.offsetTop + lg.offsetHeight + 8 : 12) + 'px';
  el.hidden = false;
}
function offscreenHide() { const el = document.getElementById('v2fOffscreen'); if (el) el.hidden = true; }
// shown only right after a design opens at the readable zoom; the user moving the view (or opening another design) ends it
{
  const v = document.getElementById('view');
  const end = (ev) => { if (!ev.target.closest?.('#v2fOffscreen')) offscreenHide(); };
  v?.addEventListener('wheel', end, { passive: true });
  v?.addEventListener('pointerdown', end);
  document.getElementById('fit')?.addEventListener('click', offscreenHide);
  window.addEventListener('keydown', (ev) => { if (!editingText(ev) && ['+', '-', '=', '0', 'f', 'F'].includes(ev.key)) offscreenHide(); });
}
{ const css = document.createElement('style'); css.textContent =
  '.v2f-offscreen{position:absolute;top:12px;left:14px;max-width:calc(100% - 28px);z-index:6;display:flex;align-items:center;gap:8px;padding:6px 8px 6px 12px;border:1px solid #F0DDAE;border-radius:8px;background:#FFF4DC;color:#5C4000;font:500 13px/1.4 var(--af-ui,inherit);box-shadow:0 2px 8px rgba(28,45,60,.12)}' +
  '.v2f-offscreen[hidden]{display:none}.v2f-offscreen button{min-height:28px;padding:0 10px;border:1px solid #D9C28A;border-radius:6px;background:#fff;color:#5C4000;font:600 13px/1 var(--af-ui,inherit);cursor:pointer}' +
  '.v2f-offscreen .v2f-offscreen-close{min-width:28px;padding:0;border-color:transparent;background:transparent;font-weight:500}';
  document.head.append(css); }
window.afOffscreenHint = { check: offscreenAfterOpen, hide: offscreenHide, shown: () => !!document.getElementById('v2fOffscreen') && !document.getElementById('v2fOffscreen').hidden };
