/**
 * @patch FP1
 * @title 小工具 FPC Pinout Planner：多廠 IC 共用 FPC 腳位規劃（原 PinBridge），專案檔 .fpcpin.json、自動暫存、中英介面
 * @layer shell
 * @anchor start .af2-tools-home .af2-tool-tile.is-gamma
 * @anchor start .af2-start-top .af2-tool-entry.is-gamma
 * @embed FPC_PINOUT_HTML legacy/tools/fpc-pinout.html
 */
// FP1 (2026-12-17, user Q1–Q18): the seventh tool, a standalone window like Gamma Tuner (80-gamma-tuner.js): a tile after
// Gamma Tuner in every 「小工具」 section and a button after it in the start top bar, both cloned from Gamma Tuner's own.
// The page is legacy/tools/fpc-pinout.html (the only source; strings are Chinese keys translated by its tL()); it talks
// to ArchFlow through window.afFpcHost { lang, close } and window.afSetLang(lang), which saves the autosave and reloads
// the page in the other language. Projects are files (.fpcpin.json); the autosave is the page's own IndexedDB.
const FPC = { name: 'FPC Pinout Planner', desc: ['多廠 IC 共用 FPC 腳位規劃', 'Shared FPC pinout for multi-vendor ICs'], long: ['匯入各家 IC 的 pad 座標，依位置對齊後分配共用的 FPC 腳位，檢查 1:1 扇出走線並匯出。', 'Import each vendor\'s IC pad coordinates, align them, assign a shared FPC pinout, check the 1:1 fan-out and export.'] };
const FPC_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="18" rx="1.5"/><path d="M10 7h4l3-2M10 12h7M10 17h4l3 2"/><path d="M17 4v16"/></svg>';
const fpcWin = toolWindow({ id: 'v2fFpcScrim', cls: 'is-fpc', build: d => { d.setAttribute('aria-label', FPC.name); d.append(fpcWin.frame({ title: FPC.name })); } });
const fpcLang = () => EN() ? 'en' : 'zh';
function openFpc() {
  const f = fpcWin.scrim().querySelector('iframe');
  if (!f.dataset.v2fLoaded) {
    f.dataset.v2fLoaded = '1';
    const cached = window.afEmbeds?.get('FPC_PINOUT_HTML');
    if (cached != null) f.srcdoc = withFonts(cached);   // FP4: the App's font (55a)
    else afLoadEmbed('FPC_PINOUT_HTML').then(html => { if (f.isConnected) f.srcdoc = withFonts(html); });
  } else { try { f.contentWindow?.afSetLang?.(fpcLang()); } catch (e) { /* ignore */ } }
  fpcWin.open(); requestAnimationFrame(() => { try { f.contentWindow?.focus(); } catch (e) { /* ignore */ } });
}
function closeFpc() { fpcWin.close(); }
window.afFpcHost = { get lang() { return fpcLang(); }, close: closeFpc };
function fpcTiles() {
  for (const home of document.querySelectorAll('.af2-tools-home')) {
    const src = home.querySelector('.af2-tool-tile.is-gamma'); if (!src) continue;
    let t = home.querySelector('.af2-tool-tile.is-fpc');
    if (!t) { t = src.cloneNode(true); t.className = 'af2-tool-tile is-fpc'; t.querySelector('.af2-tool-tile-icon').innerHTML = FPC_ICON; t.querySelector('strong').textContent = FPC.name; t.addEventListener('click', openFpc); src.after(t); }
    const lg = t.querySelector('.af2-tool-long'), sh = t.querySelector('.af2-tool-short');
    if (lg && lg.textContent !== tr(...FPC.long)) lg.textContent = tr(...FPC.long);
    if (sh && sh.textContent !== tr(...FPC.desc)) sh.textContent = tr(...FPC.desc);
  }
  for (const bar of document.querySelectorAll('.af2-start-top')) {
    const src = bar.querySelector('.af2-tool-entry.is-gamma'); if (!src) continue;
    let b = bar.querySelector('.af2-tool-entry.is-fpc');
    if (!b) {
      b = src.cloneNode(true); b.className = 'af2-btn ghost af2-tool-entry is-fpc';
      b.querySelector('svg')?.replaceWith(Object.assign(document.createElement('span'), { innerHTML: FPC_ICON }).firstChild); const sp = b.querySelector('span'); if (sp) sp.textContent = FPC.name;
      b.addEventListener('click', openFpc); src.after(b);
    }
    const tip = FPC.name + ' — ' + tr(...FPC.desc);   // icon only in the bar (UX20): name for screen readers, name — description as the tip
    if (b.getAttribute('aria-label') !== FPC.name) b.setAttribute('aria-label', FPC.name);
    if (b.dataset.tip !== tip) b.dataset.tip = tip;
    b.removeAttribute('title');
  }
}
onBodyChange(fpcTiles); fpcTiles();
new MutationObserver(() => { if (fpcWin.isOpen()) try { fpcWin.scrim().querySelector('iframe').contentWindow?.afSetLang?.(fpcLang()); } catch (e) { /* ignore */ } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
{ const css = document.createElement('style'); css.textContent =
  // FP3 (user 2026-12-17: 視窗可以更寬一些): nearly the whole window, as Pattern Generator
  // FP6: the scrim's own 24 px padding left the window 48 px narrower than this, so it sat 12 px right and down and its
  // right and bottom edges were cut off; the scrim gets 12 px as Pattern Generator's (and none, full screen, below 700 px)
  '.af2-tool-scrim:has(.af2-tooldlg.is-fpc){padding:12px}' +
  '.af2-tooldlg.is-fpc{width:calc(100vw - 24px);height:calc(100vh - 24px);max-width:2200px;max-height:1400px}' +
  '@media (max-width:700px){.af2-tool-scrim:has(.af2-tooldlg.is-fpc){padding:0}.af2-tooldlg.is-fpc{width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;border-radius:0}}' +
  '.af2-tool-entry.is-fpc svg{color:#B5651D!important}.af2-tool-tile.is-fpc .af2-tool-tile-icon{background:#FBEEDF;color:#B5651D}.af2-tool-tile.is-fpc:hover{border-color:#E8C39C!important;box-shadow:0 4px 14px -6px rgba(181,101,29,.28)!important}';
  document.head.append(css); }
window.afFpc = { open: openFpc, close: closeFpc, isOpen: fpcWin.isOpen, frame: () => document.querySelector('#v2fFpcScrim iframe') };
