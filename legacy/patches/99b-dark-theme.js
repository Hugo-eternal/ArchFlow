/**
 * @patch OPT6
 * @title 工程深色模式（跟隨系統 prefers-color-scheme 與手動切換）：UI 外框深藍灰、畫布獨立支援「簡報白底」與「深色藍圖」切換，不影響匯出色彩
 * @layer shell
 * @anchor editor .af2-status
 * @anchor start .af2-start-top
 */
/* OPT6: Engineering Dark Mode (UI Chrome Dark Mode + independent Paper Light / Blueprint Dark canvas surface).
 * Defaults to 'auto' (follows prefers-color-scheme), keeping Light mode 100% untouched when light is active.
 * In Dark mode, the canvas defaults to 'paper' (Paper Light) so hardware engineers designing at night still judge
 * PowerPoint white-slide contrast accurately, with a one-click toggle to 'blueprint' (Blueprint Dark). Exports
 * serialize raw model SVG colors and are never altered by the UI theme. */
const THEME_KEY = 'archflow-v2-theme';
const CANVAS_KEY = 'archflow-v2-canvas';
const SUN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const MOON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
const PAPER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>';
const BP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>';

const themeMql = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
let themeMode = (() => { try { const v = localStorage.getItem(THEME_KEY); return v === 'light' || v === 'dark' || v === 'auto' ? v : 'auto'; } catch { return 'auto'; } })();
let canvasMode = (() => { try { const v = localStorage.getItem(CANVAS_KEY); return v === 'blueprint' ? 'blueprint' : 'paper'; } catch { return 'paper'; } })();

const resolveTheme = () => themeMode === 'auto' ? (themeMql?.matches ? 'dark' : 'light') : themeMode;

function applyTheme() {
  const res = resolveTheme();
  const root = document.documentElement;
  if (root.dataset.afTheme !== res) root.dataset.afTheme = res;
  if (root.dataset.afThemeMode !== themeMode) root.dataset.afThemeMode = themeMode;
  const effCanvas = res === 'dark' ? canvasMode : 'paper';
  if (root.dataset.afCanvas !== effCanvas) root.dataset.afCanvas = effCanvas;
  // Keep outer wrapper background in sync so there is no white flash on reload/resize
  try {
    if (window.parent && window.parent !== window && window.parent.document?.documentElement) {
      window.parent.document.documentElement.dataset.afTheme = res;
      window.parent.document.body.style.background = res === 'dark' ? '#101720' : '#f4f6fa';
    }
  } catch (e) {}
  syncThemeControls();
}

function setThemeMode(mode) {
  if (!['auto', 'light', 'dark'].includes(mode)) return;
  themeMode = mode;
  try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
  applyTheme();
}

function setCanvasMode(mode) {
  if (!['paper', 'blueprint'].includes(mode)) return;
  canvasMode = mode;
  try { localStorage.setItem(CANVAS_KEY, mode); } catch (e) {}
  applyTheme();
}

function toggleTheme() {
  setThemeMode(resolveTheme() === 'dark' ? 'light' : 'dark');
}

function toggleCanvasSurface() {
  setCanvasMode(canvasMode === 'blueprint' ? 'paper' : 'blueprint');
}

function syncThemeControls() {
  const dark = resolveTheme() === 'dark';
  const bp = canvasMode === 'blueprint';
  // 1. Editor bottom status bar controls (zero width impact on .af2-appbar)
  const bar = document.querySelector('.af2-status');
  if (bar) {
    let wrap = bar.querySelector(':scope > .v2f-theme-wrap');
    if (!wrap) {
      wrap = document.createElement('span');
      wrap.className = 'v2f-theme-wrap';
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'v2f-theme-btn';
      btn.addEventListener('click', toggleTheme);
      const cbtn = document.createElement('button');
      cbtn.type = 'button'; cbtn.className = 'v2f-canvas-btn';
      cbtn.addEventListener('click', toggleCanvasSurface);
      wrap.append(btn, cbtn);
      const ver = bar.querySelector('.af2-status-ver');
      if (ver) ver.before(wrap); else bar.append(wrap);
    }
    const btn = wrap.querySelector('.v2f-theme-btn');
    const cbtn = wrap.querySelector('.v2f-canvas-btn');
    const tLabel = dark ? tr('深色', 'Dark') : tr('淺色', 'Light');
    const tTip = dark ? tr('切換為淺色介面', 'Switch to light interface') : tr('切換為工程深色介面', 'Switch to engineering dark interface');
    if (btn.dataset.state !== (dark ? 'd' : 'l') || btn.dataset.lang !== (EN() ? 'en' : 'zh')) {
      btn.dataset.state = dark ? 'd' : 'l'; btn.dataset.lang = EN() ? 'en' : 'zh';
      btn.innerHTML = (dark ? MOON_SVG : SUN_SVG) + '<span></span>';
      btn.querySelector('span').textContent = tLabel;
      btn.setAttribute('aria-label', tTip); btn.title = tTip;
      btn.setAttribute('aria-pressed', String(dark));
    }
    cbtn.hidden = !dark;
    if (dark) {
      const cLabel = bp ? tr('藍圖深底', 'Blueprint') : tr('簡報白底', 'Paper');
      const cTip = bp ? tr('畫布切回簡報白底（預覽 PPT 效果）', 'Switch canvas to Paper Light (PPT preview)') : tr('畫布切換為深色藍圖模式（不影響匯出）', 'Switch canvas to Blueprint Dark (exports unchanged)');
      if (cbtn.dataset.state !== (bp ? 'b' : 'p') || cbtn.dataset.lang !== (EN() ? 'en' : 'zh')) {
        cbtn.dataset.state = bp ? 'b' : 'p'; cbtn.dataset.lang = EN() ? 'en' : 'zh';
        cbtn.innerHTML = (bp ? BP_SVG : PAPER_SVG) + '<span></span>';
        cbtn.querySelector('span').textContent = cLabel;
        cbtn.setAttribute('aria-label', cTip); cbtn.title = cTip;
        cbtn.setAttribute('aria-pressed', String(bp));
      }
    }
  }
  // 2. Start screen top bar icon toggle
  for (const top of document.querySelectorAll('.af2-start-top')) {
    let b = top.querySelector(':scope > .v2f-theme-start-btn');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button';
      b.className = 'v2f-theme-start-btn';
      b.addEventListener('click', toggleTheme);
      const seg = top.querySelector('.af2-seg.dark');
      if (seg) seg.after(b); else top.append(b);
    }
    const tip = dark ? tr('切換為淺色介面', 'Switch to light interface') : tr('切換為工程深色介面', 'Switch to engineering dark interface');
    if (b.dataset.state !== (dark ? 'd' : 'l') || b.dataset.lang !== (EN() ? 'en' : 'zh')) {
      b.dataset.state = dark ? 'd' : 'l'; b.dataset.lang = EN() ? 'en' : 'zh';
      b.innerHTML = dark ? SUN_SVG : MOON_SVG;
      b.setAttribute('aria-label', tip); b.dataset.tip = tip;
      b.setAttribute('aria-pressed', String(dark));
    }
  }
}

themeMql?.addEventListener?.('change', () => { if (themeMode === 'auto') applyTheme(); });
onBodyChange(syncThemeControls);

{
  const css = document.createElement('style');
  css.id = 'v2f-dark-theme-css';
  css.textContent =
    // Status bar & start screen theme toggle controls (24px min target height per AU12, 12px scale per type-scale)
    '.v2f-theme-wrap{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto}' +
    '.v2f-theme-btn,.v2f-canvas-btn{display:inline-flex!important;align-items:center;gap:4px;height:24px!important;min-height:24px!important;padding:0 7px!important;border:1px solid var(--af-rule)!important;border-radius:5px!important;background:transparent!important;color:var(--af-muted)!important;font:500 12px/1 var(--af-ui)!important;cursor:pointer;white-space:nowrap}' +
    '.v2f-theme-btn:hover,.v2f-canvas-btn:hover{background:var(--af2-hover)!important;color:var(--af-text)!important}' +
    '.v2f-theme-btn svg,.v2f-canvas-btn svg{width:12px!important;height:12px!important;flex:none}' +
    '.v2f-theme-start-btn{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:1px solid transparent;border-radius:7px;background:transparent;color:var(--af-on-ink-2,#9FB2C6);cursor:pointer;flex:none;transition:background .12s,color .12s}' +
    '.v2f-theme-start-btn:hover{background:rgba(255,255,255,.1);color:#fff}' +
    '.v2f-theme-start-btn:focus-visible{outline:2px solid var(--af-trace);outline-offset:1px}' +
    '.v2f-theme-start-btn svg{width:15px;height:15px}' +
    '.v2f-canvas-btn[hidden]{display:none!important}' +
    '@media (max-width:720px){.v2f-theme-btn span,.v2f-canvas-btn span{display:none}}' +

    // Engineering Dark Mode (Drafting Dark UI Chrome) — zero impact when data-af-theme="light"
    'html[data-af-theme="dark"]{' +
      'color-scheme:dark;' +
      '--af-ink:#0B1118;--af-ink-2:#141F2B;--af-ink-3:#243547;--af-on-ink:#E9EFF5;--af-on-ink-2:#9FB2C6;' +
      '--af-board:#101720;--af-sheet:#16202C;--af-paper:#1B2736;--af-rule:#2A3A4D;--af-rule-2:#223041;' +
      '--af-text:#E6EDF5;--af-muted:#9EB1C5;--af-faint:#8297AE;' +
      '--af-trace:#5AA2E8;--af-trace-hover:#76B4F0;--af-trace-tint:#1B314A;' +
      '--af-copper:#E59B43;--af-copper-soft:#3A2A16;--af-danger:#F06D60;' +
      '--af2-hover:#1E2C3B;--af2-green:#4CB782;--af2-green-tint:#183629;--af2-copper-tint:#3A2A16;' +
      '--bg:#101720;--panel:#16202C;--line:#2A3A4D;--text:#E6EDF5;--muted:#9EB1C5;' +
    '}' +
    // Chrome surfaces that hardcoded #fff in shell/legacy stylesheets
    'html[data-af-theme="dark"] .af2-menu,html[data-af-theme="dark"] .af2-sheet,html[data-af-theme="dark"] dialog,' +
    'html[data-af-theme="dark"] .af2-field,html[data-af-theme="dark"] .af2-type,html[data-af-theme="dark"] .af2-choice,' +
    'html[data-af-theme="dark"] .af2-tool-tile,html[data-af-theme="dark"] .af2-selbar,html[data-af-theme="dark"] .af2-tips,' +
    'html[data-af-theme="dark"] .af2-tooldlg.is-toolbox,html[data-af-theme="dark"] .v2f-tb-top{' +
      'background:var(--af-sheet)!important;color:var(--af-text)!important;border-color:var(--af-rule)!important' +
    '}' +
    'html[data-af-theme="dark"] .af2-type[aria-checked=true],html[data-af-theme="dark"] .af2-choice[aria-checked=true],' +
    'html[data-af-theme="dark"] .af2-pal-bar,html[data-af-theme="dark"] .af2-menu-item:hover,html[data-af-theme="dark"] .af2-menu-item:focus-visible{' +
      'background:#1E3145!important' +
    '}' +
    'html[data-af-theme="dark"] .af2-seg:not(.dark),html[data-af-theme="dark"] .v2f-tb-tabs{' +
      'background:#101822!important' +
    '}' +
    'html[data-af-theme="dark"] .af2-seg:not(.dark) button[aria-checked=true],html[data-af-theme="dark"] .v2f-tb-app[aria-selected=true]{' +
      'background:#223244!important;color:#F0F5FA!important' +
    '}' +
    'html[data-af-theme="dark"] .v2f-tb-title,html[data-af-theme="dark"] .v2f-tb-app{color:var(--af-text)!important}' +
    'html[data-af-theme="dark"] .v2f-tb-act{background:#1D2A38!important;border-color:#2E4054!important;color:#D8E4F0!important}' +
    'html[data-af-theme="dark"] .v2f-tb-act[aria-pressed=true]{background:#1B314A!important;border-color:#5AA2E8!important;color:#9CCBF7!important}' +
    'html[data-af-theme="dark"] .v2f-tb-apply{background:#163327!important;border-color:#2F7D5B!important;color:#7CE0AE!important}' +
    'html[data-af-theme="dark"] .af2-start-actions{background:linear-gradient(rgba(22,32,44,0),#16202C 22%)!important}' +
    'html[data-af-theme="dark"] .af2-kbd{background:#1D2A38;border-color:#304256;color:#C0D0E0}' +
    'html[data-af-theme="dark"] body.af2 #rfFormatPanel:not([hidden]),html[data-af-theme="dark"] body.af2 #rfAlignGridPanel:not([hidden]){' +
      'background:#131C27!important;border-bottom-color:var(--af-rule)!important' +
    '}' +
    'html[data-af-theme="dark"] .af2-board{background-color:#0E151E!important}' +
    'html[data-af-theme="dark"] .v2f-narrow-hint{background:#3A2A16!important;color:#F3C27A!important}' +
    'html[data-af-theme="dark"] .v2f-recover-snap select{background:#1B2736;border-color:#2A3A4D;color:#E6EDF5}' +

    // Paper Light Canvas (default inside Dark Mode): crisp presentation white paper so PPT slide contrast stays true
    'html[data-af-theme="dark"][data-af-canvas="paper"] #view{' +
      'background:#F6F8FA!important;color:#14202C!important' +
    '}' +
    'html[data-af-theme="dark"][data-af-canvas="paper"] #world,' +
    'html[data-af-theme="dark"][data-af-canvas="paper"] #blocks .block{' +
      'color:#14202C' +
    '}' +

    // Blueprint Dark Canvas (optional in Dark Mode): low-glare deep engineering blueprint surface
    'html[data-af-theme="dark"][data-af-canvas="blueprint"] #view{' +
      'background:#0C1624!important;' +
      'background-image:radial-gradient(rgba(90,162,232,.16) 1px,transparent 1px)!important;' +
      'background-size:20px 20px!important' +
    '}' +
    'html[data-af-theme="dark"][data-af-canvas="blueprint"] #world{' +
      'filter:invert(.88) hue-rotate(180deg)' +
    '}';
  document.head.append(css);
}

applyTheme();
window.afTheme = {
  mode: () => themeMode,
  resolved: resolveTheme,
  canvas: () => canvasMode,
  setMode: setThemeMode,
  setCanvas: setCanvasMode,
  toggle: toggleTheme,
  toggleCanvas: toggleCanvasSurface
};
