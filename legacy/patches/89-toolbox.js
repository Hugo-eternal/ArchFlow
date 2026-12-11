/**
 * @patch TB1
 * @title Tool Box（工具箱）：收納小應用（PCB 線寬計算、電阻分壓／回授計算、單位換算、RC 延遲／軟啟動計算）；起始畫面「小工具」多一張卡片、上方列多一個按鈕；開著時底下畫面 inert（CR13）
 * @layer shell
 * @anchor start .af2-tools-home .af2-tool-tile
 * @anchor start .af2-start-top .af2-tool-entry
 * @embed PCB_TRACE_HTML legacy/tools/pcb-trace-width.html
 * @embed DIVIDER_HTML legacy/tools/resistor-divider.html
 * @embed UNIT_HTML legacy/tools/unit-converter.html
 * @embed DELAY_HTML legacy/tools/delay-softstart.html
 */
// The toolbox is one tool window (the shell's .af2-tool-scrim / .af2-tooldlg classes). Its title bar holds the name
// "Tool Box" (English in both languages, like the other tools), one tab per app (icon + name, ←/→ to move) and ×;
// the chosen app gets the whole window below. Each app is a page in legacy/tools/ embedded with @embed
// and shown in its own iframe (loaded on first use, kept while ArchFlow is open, so its inputs stay).
// To add an app: put its page in legacy/tools/, add an @embed line above and one entry to TOOLBOX_APPS.
// Apps read window.parent.afToolboxHost.lang and may define window.afSetLang(lang) to follow language changes.
const TOOLBOX_APPS = [
  { id: 'pcb-trace', name: ['PCB 線寬計算', 'PCB trace width'], desc: ['依電流、銅厚與環境溫度算線寬（IPC-2152）', 'Trace width from current, copper weight and ambient temperature (IPC-2152)'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="9" width="5" height="6" rx="1"/><rect x="16" y="9" width="5" height="6" rx="1"/><path d="M8 12h8"/><path d="M12 5v3M12 16v3"/></svg>',
    html: () => PCB_TRACE_HTML },
  { id: 'divider', name: ['電阻分壓／回授計算', 'Resistor divider'], desc: ['DC-DC／LDO 回授與分壓的電阻組合；最接近的標準值與兩顆串並聯組合', 'Resistor pairs for DC-DC / LDO feedback and dividers; closest standard values and two-part series / parallel combinations'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v3"/><rect x="9" y="5" width="6" height="5" rx="1"/><path d="M12 10v4h6"/><rect x="9" y="14" width="6" height="5" rx="1"/><path d="M12 19v3"/></svg>',
    html: () => DIVIDER_HTML },
  { id: 'units', name: ['單位換算', 'Unit converter'], desc: ['mil／mm、銅厚 oz／µm、截面積與 AWG、°C／°F', 'mil / mm, copper oz / µm, cross-section and AWG, °C / °F'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h18v8H3z"/><path d="M7 8v3"/><path d="M11 8v4"/><path d="M15 8v3"/><path d="M19 8v4"/></svg>',
    html: () => UNIT_HTML },
  { id: 'delay-softstart', name: ['RC 延遲／軟啟動計算', 'RC delay / soft-start'], desc: ['EN／RESET 的 RC 延遲（含公差與門檻）、Load switch 軟啟動的湧浪電流與開關能量', 'EN / RESET RC delays with tolerances and thresholds; load-switch soft-start inrush and switch energy'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19c3 0 5-11 18-13"/><path d="M3 11h18" stroke-dasharray="2 3"/></svg>',
    html: () => DELAY_HTML },
];
const TOOLBOX = { name: ['Tool Box', 'Tool Box'], desc: ['小應用合集：PCB 線寬、電阻分壓等', 'Small apps: PCB trace width, resistor divider and more'], long: ['常用的小計算與小工具集中在這裡，例如 PCB 線寬、電阻分壓與回授計算。', 'Small calculators and helpers in one place, such as PCB trace width and resistor dividers.'] };
const TOOLBOX_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/><path d="M10 12v2h4v-2"/></svg>';
const TB_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
let toolboxOpener = null, toolboxApp = TOOLBOX_APPS[0].id;
window.afToolboxHost = { get lang() { return EN() ? 'en' : 'zh'; }, close: () => closeToolbox() };

function toolboxScrim() {
  let s = document.getElementById('v2fToolboxScrim'); if (s) return s;
  s = document.createElement('div'); s.id = 'v2fToolboxScrim'; s.className = 'af2-tool-scrim'; s.hidden = true;
  s.innerHTML = '<div class="af2-tooldlg is-toolbox" role="dialog" aria-modal="true"><div class="v2f-tb-top"><span class="v2f-tb-icon">' + TOOLBOX_ICON + '</span><span class="v2f-tb-title"></span><div class="v2f-tb-tabs" role="tablist"></div><span class="v2f-tb-grow"></span><button type="button" class="v2f-tb-close">' + TB_CLOSE + '</button></div><div class="v2f-tb-stage" role="tabpanel"></div></div>';
  s.addEventListener('pointerdown', e => { if (e.target === s) closeToolbox(); });
  s.querySelector('.v2f-tb-close').addEventListener('click', closeToolbox);
  s.addEventListener('keydown', toolboxEsc);
  document.body.append(s); return s;
}
function toolboxTexts() {
  const s = toolboxScrim(), d = s.querySelector('[role=dialog]');
  d.setAttribute('aria-label', tr(...TOOLBOX.name)); s.querySelector('.v2f-tb-title').textContent = tr(...TOOLBOX.name);
  s.querySelector('.v2f-tb-close').setAttribute('aria-label', tr('關閉工具箱', 'Close the toolbox'));
  const tabs = s.querySelector('.v2f-tb-tabs'); tabs.setAttribute('aria-label', tr('小應用', 'Apps'));
  if (!tabs.children.length) {
    for (const a of TOOLBOX_APPS) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'v2f-tb-app'; b.setAttribute('role', 'tab'); b.dataset.app = a.id;
      b.innerHTML = '<span class="v2f-tb-app-icon">' + a.icon + '</span><span class="v2f-tb-app-name"></span>';
      b.addEventListener('click', () => showToolboxApp(a.id)); tabs.append(b);
    }
    tabs.addEventListener('keydown', ev => { // ←/→/Home/End move between apps (tab pattern)
      const list = [...tabs.children], i = list.indexOf(document.activeElement); if (i < 0) return;
      const j = ev.key === 'ArrowRight' ? (i + 1) % list.length : ev.key === 'ArrowLeft' ? (i - 1 + list.length) % list.length : ev.key === 'Home' ? 0 : ev.key === 'End' ? list.length - 1 : -1;
      if (j < 0) return; ev.preventDefault(); list[j].focus(); showToolboxApp(list[j].dataset.app);
    });
  }
  for (const b of tabs.children) { const a = TOOLBOX_APPS.find(x => x.id === b.dataset.app); b.querySelector('.v2f-tb-app-name').textContent = tr(...a.name); b.title = tr(...a.desc); }
}
function showToolboxApp(id) {
  const s = toolboxScrim(), a = TOOLBOX_APPS.find(x => x.id === id) || TOOLBOX_APPS[0]; toolboxApp = a.id;
  for (const b of s.querySelectorAll('.v2f-tb-app')) { const on = b.dataset.app === a.id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; }
  const stage = s.querySelector('.v2f-tb-stage'); let f = stage.querySelector(`iframe[data-app="${a.id}"]`);
  if (!f) { f = document.createElement('iframe'); f.className = 'af2-tool-frame'; f.dataset.app = a.id; f.setAttribute('allow', 'clipboard-read *; clipboard-write *'); f.srcdoc = a.html(); f.addEventListener('load', () => { try { f.contentWindow.addEventListener('keydown', toolboxEsc); } catch (e) { /* ignore */ } }); stage.append(f); }
  f.title = tr(...a.name); stage.setAttribute('aria-label', tr(...a.name));
  for (const x of stage.querySelectorAll('iframe')) x.hidden = x !== f;
  try { f.contentWindow?.afSetLang?.(EN() ? 'en' : 'zh'); } catch (e) { /* ignore */ }
  return f;
}
// CR13: while the toolbox is open the rest of the page is inert, so Tab stays in the window (it was aria-modal, but Tab
// walked on into the editor underneath). Only the elements this step made inert are released again.
const toolboxInert = new Set();
function toolboxInertOn(s) { for (const el of document.body.children) if (el !== s && !el.inert) { el.inert = true; toolboxInert.add(el); } }
function toolboxInertOff() { for (const el of toolboxInert) el.inert = false; toolboxInert.clear(); }
function openToolbox(id) {
  const s = toolboxScrim(); if (s.hidden) toolboxOpener = document.activeElement; toolboxTexts();
  const f = showToolboxApp(id || toolboxApp); s.hidden = false; toolboxInertOn(s);
  requestAnimationFrame(() => { try { s.querySelector('.v2f-tb-app[aria-selected=true]')?.focus(); } catch (e) { /* ignore */ } });
  return f;
}
function closeToolbox() { const s = document.getElementById('v2fToolboxScrim'); if (!s || s.hidden) return; s.hidden = true; toolboxInertOff(); try { toolboxOpener?.focus?.({ preventScroll: true }); } catch (e) { /* ignore */ } }
function toolboxEsc(ev) { if (ev.key !== 'Escape' || ev.defaultPrevented) return; ev.preventDefault(); ev.stopPropagation(); closeToolbox(); }
window.addEventListener('keydown', ev => { const s = document.getElementById('v2fToolboxScrim'); if (s && !s.hidden) toolboxEsc(ev); });

function toolboxEntries() {
  for (const home of document.querySelectorAll('.af2-tools-home')) {
    if (home.querySelector('.af2-tool-tile.is-toolbox')) continue; const tiles = home.querySelectorAll('.af2-tool-tile'), src = tiles[tiles.length - 1]; if (!src || src.classList.contains('is-toolbox')) continue;
    const t = src.cloneNode(true); t.className = 'af2-tool-tile is-toolbox';
    t.querySelector('.af2-tool-tile-icon').innerHTML = TOOLBOX_ICON; t.querySelector('strong').textContent = tr(...TOOLBOX.name);
    const lg = t.querySelector('.af2-tool-long'), sh = t.querySelector('.af2-tool-short'); if (lg) lg.textContent = tr(...TOOLBOX.long); if (sh) sh.textContent = tr(...TOOLBOX.desc);
    t.addEventListener('click', () => openToolbox()); src.after(t);
  }
  for (const bar of document.querySelectorAll('.af2-start-top')) {
    if (bar.querySelector('.af2-tool-entry.is-toolbox')) continue; const all = bar.querySelectorAll('.af2-tool-entry'), src = all[all.length - 1]; if (!src || src.classList.contains('is-toolbox')) continue;
    const b = src.cloneNode(true); b.className = 'af2-btn ghost af2-tool-entry is-toolbox'; b.title = tr(...TOOLBOX.name) + ' — ' + tr(...TOOLBOX.desc);   // UX20: icon only in the bar, so the hint names it
    b.querySelector('svg')?.replaceWith(Object.assign(document.createElement('span'), { innerHTML: TOOLBOX_ICON }).firstChild); const sp = b.querySelector('span'); if (sp) sp.textContent = tr(...TOOLBOX.name);
    b.setAttribute('aria-label', tr(...TOOLBOX.name)); b.addEventListener('click', () => openToolbox()); src.after(b);
  }
  // the clones keep their text when the language changes: refresh it (the shell re-renders its own tiles)
  for (const t of document.querySelectorAll('.af2-tool-tile.is-toolbox')) { const st = t.querySelector('strong'), n = tr(...TOOLBOX.name); if (st && st.textContent !== n) { st.textContent = n; const lg = t.querySelector('.af2-tool-long'), sh = t.querySelector('.af2-tool-short'); if (lg) lg.textContent = tr(...TOOLBOX.long); if (sh) sh.textContent = tr(...TOOLBOX.desc); } }
  for (const b of document.querySelectorAll('.af2-tool-entry.is-toolbox')) { const n = tr(...TOOLBOX.name), sp = b.querySelector('span'); if (sp && sp.textContent !== n) { sp.textContent = n; b.setAttribute('aria-label', n); b.dataset.tip = n + ' — ' + tr(...TOOLBOX.desc); } }
}
new MutationObserver(toolboxEntries).observe(document.body, { childList: true, subtree: true });
new MutationObserver(() => { const s = document.getElementById('v2fToolboxScrim'); if (s && !s.hidden) { toolboxTexts(); showToolboxApp(toolboxApp); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
toolboxEntries();
{ const css = document.createElement('style'); css.textContent =
  '.af2-tool-entry.is-toolbox svg{color:#5E4FA8!important}.af2-tool-tile.is-toolbox .af2-tool-tile-icon{background:#EEEBF8;color:#5E4FA8}.af2-tool-tile.is-toolbox:hover{border-color:#C3BBE6!important;box-shadow:0 4px 14px -6px rgba(94,79,168,.28)!important}' +
  // six cards on the start board: one row of six; UX13: the board (not the window) decides, since the board is only the
  // right half of the start screen: three-and-three (names only, the line under them in the tooltip) when it is narrower
  // than 760 px, two per row below 300 px
  '.af2-board{container-type:inline-size}' +
  '.af2-tools-home.is-board{grid-template-columns:repeat(6,minmax(0,1fr))!important;width:min(1180px,calc(100% - 48px))!important}' +
  '@container (max-width:760px){.af2-tools-home.is-board{grid-template-columns:repeat(3,minmax(0,1fr))!important}.af2-tools-home.is-board .af2-tool-short{display:none!important}.af2-tools-home.is-board .af2-tool-tile{padding:10px 12px!important}}@container (max-width:300px){.af2-tools-home.is-board{grid-template-columns:repeat(2,minmax(0,1fr))!important}}' +
  // the toolbox window: title bar, app list, app
  '.af2-tooldlg.is-toolbox{display:flex;flex-direction:column;background:#F3F5F8}' +
  '.v2f-tb-top{height:56px;flex:none;display:flex;align-items:center;gap:10px;padding:0 12px 0 18px;background:#fff;border-bottom:1px solid #E1E7EE}' +
  '.v2f-tb-icon{width:28px;height:28px;border-radius:7px;display:grid;place-items:center;background:#EEEBF8;color:#5E4FA8;flex:none}.v2f-tb-icon svg{width:16px;height:16px}' +
  '.v2f-tb-title{font-size:16px;font-weight:700;letter-spacing:-.2px;color:#14202C;white-space:nowrap;padding-right:14px;margin-right:4px;border-right:1px solid #E1E7EE;line-height:28px}.v2f-tb-grow{flex:1}' +
  '.v2f-tb-close{width:32px!important;height:32px!important;min-width:0!important;padding:0!important;display:inline-grid!important;place-items:center;border:0!important;border-radius:6px!important;background:transparent!important;cursor:pointer;color:#5B6B7C!important;flex:none}.v2f-tb-close:hover{background:#EEF2F6!important;color:#14202C!important}.v2f-tb-close svg{width:18px!important;height:18px!important}' +
  // app tabs: the segmented look of the tools' own tabs (Gamma Tuner), each with its icon; they scroll when there are many
  '.v2f-tb-tabs{display:flex;gap:2px;background:#EEF2F6;border-radius:9px;padding:3px;min-width:0;overflow-x:auto;scrollbar-width:none}.v2f-tb-tabs::-webkit-scrollbar{display:none}' +
  '.v2f-tb-app{display:inline-flex!important;align-items:center;gap:7px;height:30px!important;min-height:0!important;padding:0 12px 0 8px!important;border:0!important;border-radius:7px!important;background:none!important;cursor:pointer;color:#4A5B6C!important;font:500 13px/1 inherit!important;white-space:nowrap;flex:none;box-shadow:none!important}' +
  '.v2f-tb-app:hover{color:#14202C!important;background:rgba(255,255,255,.55)!important}.v2f-tb-app[aria-selected=true]{background:#fff!important;color:#14202C!important;font-weight:600!important;box-shadow:0 1px 2px rgba(15,24,33,.12)!important}' +
  '.v2f-tb-app:focus-visible,.v2f-tb-close:focus-visible{outline:2px solid #2B5C8A;outline-offset:1px}' +
  '.v2f-tb-app-icon{width:20px;height:20px;border-radius:5px;display:grid;place-items:center;background:#F4EADC;color:#7A4A12;flex:none}.v2f-tb-app-icon svg{width:13px;height:13px}' +
  '.v2f-tb-stage{flex:1;min-width:0;min-height:0;position:relative}.v2f-tb-stage iframe{position:absolute;inset:0}' +
  '@media (max-width:640px){.v2f-tb-top{padding:0 8px 0 12px;gap:8px}.v2f-tb-icon{display:none}.v2f-tb-title{padding-right:10px}}';
  document.head.append(css); }
window.afToolbox = { open: openToolbox, close: closeToolbox, isOpen: () => !document.getElementById('v2fToolboxScrim')?.hidden, apps: () => TOOLBOX_APPS.map(a => a.id), frame: id => document.querySelector(`#v2fToolboxScrim iframe[data-app="${id || toolboxApp}"]`) };
