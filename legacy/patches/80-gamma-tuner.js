/**
 * @patch T1
 * @title 小工具 Gamma Tuner：VLC 調整、Gamma 曲線比較、灰階追蹤（CIE 1931、NTSC）
 * @layer shell
 * @anchor start .af2-tools-home .af2-tool-tile
 * @anchor start .af2-start-top .af2-tool-entry
 * @embed GAMMA_TUNER_HTML legacy/tools/gamma-tuner.html
 */
// The React shell lists its tools in a closed array (no source), so the fifth tool is added after it renders:
// a tile in every "小工具" section and a button next to the other tool buttons in the start top bar, both
// built by cloning the shell's own pg elements (same look; the clones carry no React handlers). The tool opens
// in the shell's tool-window classes (.af2-tool-scrim / .af2-tooldlg / .af2-tool-frame), in an iframe that is
// kept while ArchFlow is open, so its data stays between openings. The page is legacy/tools/gamma-tuner.html;
// it talks to ArchFlow only through window.afGammaHost { lang, close } (and shows its own toasts).
const GAMMA = { name: 'Gamma Tuner', desc: ['VLC 調整、曲線比較、灰階追蹤', 'VLC tuning, curve comparison, gray tracking'], long: ['貼上 VLC 與亮度算出新的 VLC；比較多條 Gamma 曲線；以 CIE 1931 檢查灰階色偏與 NTSC。', 'Paste VLC and luminance to get new VLC values; compare gamma curves; check gray tracking and NTSC on CIE 1931.'] };
const GAMMA_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4v16h16"/><path d="M7 18c5 0 9-4 11-12"/></svg>';
let gammaOpener = null;
function gammaScrim() {
  let s = document.getElementById('v2fGammaScrim'); if (s) return s;
  s = document.createElement('div'); s.id = 'v2fGammaScrim'; s.className = 'af2-tool-scrim'; s.hidden = true;
  s.innerHTML = '<div class="af2-tooldlg is-gamma" role="dialog" aria-modal="true" aria-label="Gamma Tuner"><iframe class="af2-tool-frame" title="Gamma Tuner" allow="clipboard-read; clipboard-write"></iframe></div>';
  s.addEventListener('pointerdown', e => { if (e.target === s) closeGamma(); });
  document.body.append(s); return s;
}
function openGamma() {
  const s = gammaScrim(), f = s.querySelector('iframe'); gammaOpener = document.activeElement;
  if (!f.srcdoc) f.srcdoc = GAMMA_TUNER_HTML;  // loaded once; later openings keep the tool's state
  s.hidden = false; requestAnimationFrame(() => { try { f.contentWindow?.focus(); } catch (e) { /* ignore */ } });
}
function closeGamma() { const s = document.getElementById('v2fGammaScrim'); if (!s || s.hidden) return; s.hidden = true; try { gammaOpener?.focus?.({ preventScroll: true }); } catch (e) { /* ignore */ } }
window.afGammaHost = { get lang() { return EN() ? 'en' : 'zh'; }, close: closeGamma };
function gammaTiles() {
  for (const home of document.querySelectorAll('.af2-tools-home')) {
    if (home.querySelector('.af2-tool-tile.is-gamma')) continue; const src = home.querySelector('.af2-tool-tile.is-pg') || home.querySelector('.af2-tool-tile'); if (!src) continue;
    const t = src.cloneNode(true); t.className = 'af2-tool-tile is-gamma';
    t.querySelector('.af2-tool-tile-icon').innerHTML = GAMMA_ICON; t.querySelector('strong').textContent = GAMMA.name;
    const lg = t.querySelector('.af2-tool-long'), sh = t.querySelector('.af2-tool-short'); if (lg) lg.textContent = tr(...GAMMA.long); if (sh) sh.textContent = tr(...GAMMA.desc);
    t.addEventListener('click', openGamma); src.parentElement.insertBefore(t, src.nextSibling);
  }
  for (const bar of document.querySelectorAll('.af2-start-top')) {
    if (bar.querySelector('.af2-tool-entry.is-gamma')) continue; const src = bar.querySelector('.af2-tool-entry.is-pg') || [...bar.querySelectorAll('.af2-tool-entry')].pop(); if (!src) continue;
    const b = src.cloneNode(true); b.className = 'af2-btn ghost af2-tool-entry is-gamma'; b.title = tr(...GAMMA.desc);
    b.querySelector('svg')?.replaceWith(Object.assign(document.createElement('span'), { innerHTML: GAMMA_ICON }).firstChild); const sp = b.querySelector('span'); if (sp) sp.textContent = GAMMA.name;
    b.addEventListener('click', openGamma); src.after(b);
  }
  // tool buttons can show their icon only: keep their name for screen readers and the tooltip
  for (const e of document.querySelectorAll('.af2-start-top .af2-tool-entry')) { const n = e.querySelector('span')?.textContent.trim(); if (n && e.getAttribute('aria-label') !== n) { e.setAttribute('aria-label', n); e.title = n + (e.title && e.title !== n && !e.title.startsWith(n) ? ' — ' + e.title : ''); } }
}
/* AU13: the five-card panel is taller (about 210 px at 1440 × 900) than the 200 px the start board kept free below the
   preview, so it covered the preview's caption. Its real height goes into --v2f-tools-h; the board keeps that much
   room (plus its 28 px offset and a 20 px gap) and the preview shrinks to the height that is left. */
const toolsRO = new ResizeObserver(es => { for (const e of es) { const b = e.target.closest('.af2-board'); if (!b) continue; const h = Math.ceil(e.target.getBoundingClientRect().height) + 'px'; if (b.style.getPropertyValue('--v2f-tools-h') !== h) b.style.setProperty('--v2f-tools-h', h); } });
function watchToolsPanel() { for (const p of document.querySelectorAll('.af2-board .af2-tools-home.is-board')) if (!p.dataset.v2fRo) { p.dataset.v2fRo = '1'; toolsRO.observe(p); } }
new MutationObserver(() => { gammaTiles(); watchToolsPanel(); }).observe(document.body, { childList: true, subtree: true }); gammaTiles(); watchToolsPanel();
{ const css = document.createElement('style'); css.textContent =
  '.af2-tool-entry.is-gamma svg{color:#1F7A6B!important}.af2-tool-tile.is-gamma .af2-tool-tile-icon{background:#E3F2EF;color:#1F7A6B}.af2-tool-tile.is-gamma:hover{border-color:#9CCFC4!important;box-shadow:0 4px 14px -6px rgba(31,122,107,.28)!important}' +
  // five tools: the start board shows them as one row of five, three-and-two on narrower windows
  // five tools on the start board: compact cards (icon above the name) in one row; names never break inside a word
  '.af2-tools-home.is-board{grid-template-columns:repeat(5,minmax(0,1fr))!important;width:min(1120px,calc(100% - 48px))!important}' +
  '.af2-tools-home.is-board .af2-tool-tile{flex-direction:column!important;align-items:flex-start!important;gap:8px!important}' +
  '.af2-tools-home .af2-tool-tile strong{overflow-wrap:normal!important;word-break:normal!important;hyphens:none}' +
  '.af2-tools-home.is-board .af2-tool-tile-go{display:none!important}' +
  '@media (max-width:820px){.af2-tools-home.is-board{grid-template-columns:repeat(3,minmax(0,1fr))!important}}@media (max-width:560px){.af2-tools-home.is-board{grid-template-columns:minmax(0,1fr)!important}}' +
  // AU13: room below the preview = the panel's height + 28 px offset + 20 px gap; the preview (530:360) fits what is left
  // (board padding 40 px top; caption about 70 px with its gap)
  '.af2-board:has(.af2-tools-home.is-board){padding-bottom:calc(var(--v2f-tools-h,190px) + 48px)!important}' +
  '.af2-board:has(.af2-tools-home.is-board) .af2-board-stage{width:min(100%,760px,max(280px,calc((100vh - 64px - 40px - var(--v2f-tools-h,190px) - 48px - 70px) * 530 / 360)))}' +
  '@media (max-height:760px){.af2-board:has(.af2-tools-home.is-board){padding-bottom:40px!important}.af2-board:has(.af2-tools-home.is-board) .af2-board-stage{width:min(100%,760px)}}' +
  // top bar: one more tool button; the tagline gives way first, then the tool buttons show their icon only (name kept in title/aria-label)
  '@media (max-width:1600px){.af2-start-tag{display:none!important}}@media (max-width:1400px){.af2-start-top .af2-tool-entry span{display:none!important}.af2-start-top .af2-tool-entry{padding:0 9px!important}}';
  document.head.append(css); }
window.afGamma = { open: openGamma, close: closeGamma, isOpen: () => !document.getElementById('v2fGammaScrim')?.hidden };
