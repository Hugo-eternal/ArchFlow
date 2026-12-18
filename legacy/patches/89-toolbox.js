/**
 * @patch TB1
 * @title Tool Box（工具箱）：收納小應用（PCB 線寬計算、電阻分壓／回授計算、單位換算、RC 延遲／軟啟動計算、LCD 介面頻寬計算、TDDI 觸控設計評估）；起始畫面「小工具」多一張卡片、上方列多一個按鈕；開著時底下畫面 inert（CR13）
 * @layer shell
 * @anchor start .af2-tools-home .af2-tool-tile
 * @anchor start .af2-start-top .af2-tool-entry
 * @embed PCB_TRACE_HTML legacy/tools/pcb-trace-width.html
 * @embed DIVIDER_HTML legacy/tools/resistor-divider.html
 * @embed UNIT_HTML legacy/tools/unit-converter.html
 * @embed DELAY_HTML legacy/tools/delay-softstart.html
 * @embed LCD_BW_HTML legacy/tools/lcd-bandwidth.html
 * @embed TDDI_HTML legacy/tools/tddi-touch.html
 */
// The toolbox is one tool window (the shell's .af2-tool-scrim / .af2-tooldlg classes). Its title bar holds the name
// "Tool Box" (English in both languages, like the other tools), one tab per app (icon + name, ←/→ to move) and ×;
// the chosen app gets the whole window below. Each app is a page in legacy/tools/ embedded with @embed
// and shown in its own iframe (loaded on first use, kept while ArchFlow is open, so its inputs stay).
// To add an app: put its page in legacy/tools/, add an @embed line above and one entry to TOOLBOX_APPS.
// Apps read window.parent.afToolboxHost.lang and may define window.afSetLang(lang) to follow language changes.
const TOOLBOX_APPS = [
  { id: 'pcb-trace', name: ['PCB 線寬計算', 'PCB trace width'], desc: ['依電流、銅厚與環境溫度算線寬（IPC-2152）；多線審查一次檢查多條電源與訊號', 'Trace width from current, copper weight and ambient temperature (IPC-2152); a multi-trace review checks many rails and signals'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="9" width="5" height="6" rx="1"/><rect x="16" y="9" width="5" height="6" rx="1"/><path d="M8 12h8"/><path d="M12 5v3M12 16v3"/></svg>',
    embed: 'PCB_TRACE_HTML' },
  { id: 'divider', name: ['電阻分壓／回授計算', 'Resistor divider'], desc: ['DC-DC／LDO 回授與分壓的電阻組合；最接近的標準值與兩顆串並聯組合', 'Resistor pairs for DC-DC / LDO feedback and dividers; closest standard values and two-part series / parallel combinations'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v3"/><rect x="9" y="5" width="6" height="5" rx="1"/><path d="M12 10v4h6"/><rect x="9" y="14" width="6" height="5" rx="1"/><path d="M12 19v3"/></svg>',
    embed: 'DIVIDER_HTML' },
  { id: 'units', name: ['單位換算', 'Unit converter'], desc: ['mil／mm、銅厚 oz／µm、截面積與 AWG、°C／°F', 'mil / mm, copper oz / µm, cross-section and AWG, °C / °F'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h18v8H3z"/><path d="M7 8v3"/><path d="M11 8v4"/><path d="M15 8v3"/><path d="M19 8v4"/></svg>',
    embed: 'UNIT_HTML' },
  { id: 'delay-softstart', name: ['RC 延遲／軟啟動計算', 'RC delay / soft-start'], desc: ['EN／RESET 的 RC 延遲（含公差與門檻）、Load switch 軟啟動的湧浪電流與開關能量', 'EN / RESET RC delays with tolerances and thresholds; load-switch soft-start inrush and switch energy'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19c3 0 5-11 18-13"/><path d="M3 11h18" stroke-dasharray="2 3"/></svg>',
    embed: 'DELAY_HTML' },
  // TB12: ported from LCD Interface Bandwidth Calculator V1.2 (vendor/toolbox/)
  { id: 'lcd-bandwidth', name: ['LCD 介面頻寬計算', 'LCD interface bandwidth'], desc: ['LVDS／eDP 的像素時脈、視訊頻寬、每 lane 速率與 IC 數量比較', 'LVDS / eDP pixel clock, video bandwidth, per-lane rate and IC quantity comparison'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="14" height="10" rx="1.5"/><path d="M6 18h6"/><path d="M9 14v4"/><path d="M19 7v10"/><path d="M22 9v6"/></svg>',
    embed: 'LCD_BW_HTML' },
  // TB13: ported from TDDI Touch Design Evaluator V1.2 (vendor/toolbox/)
  { id: 'tddi-touch', name: ['TDDI 觸控設計評估', 'TDDI touch evaluator'], desc: ['PPI、TDDI Source 容量與觸控感測矩陣（節點數、間距）', 'PPI, TDDI source capacity and the touch sensor matrix (nodes, pitch)'],
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>',
    embed: 'TDDI_HTML' },
];
const TOOLBOX = { name: ['Tool Box', 'Tool Box'], desc: ['小應用合集：PCB 線寬、電阻分壓等', 'Small apps: PCB trace width, resistor divider and more'], long: ['常用的小計算與小工具集中在這裡，例如 PCB 線寬、電阻分壓與回授計算。', 'Small calculators and helpers in one place, such as PCB trace width and resistor dividers.'] };
const TOOLBOX_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/><path d="M10 12v2h4v-2"/></svg>';
const TB_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
const TB_PIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><rect x="11" y="11" width="8" height="7" rx="1" fill="currentColor" fill-opacity=".18"/></svg>';
const TB_MIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
const TB_APPLY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>';
let toolboxApp = TOOLBOX_APPS[0].id, toolboxPip = false, toolboxMin = false;

function readToolboxSummary() {
  const f = document.querySelector(`#v2fToolboxScrim iframe[data-app="${toolboxApp}"]`);
  let doc;
  try { doc = f?.contentDocument; } catch { return ''; }
  if (!doc) return '';
  // TB12: newer apps describe their own result
  try { if (typeof f.contentWindow.afToolSummary === 'function') return String(f.contentWindow.afToolSummary() || ''); } catch { return ''; }
  const txt = sel => (doc.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim();
  const val = sel => (doc.querySelector(sel)?.value || '').trim();
  if (toolboxApp === 'pcb-trace') {
    const w = txt('#w'), cur = val('#cur'), amb = val('#amb'), rV = txt('#rV');
    const oz = txt('#ozc button[aria-pressed="true"]') || val('#oz') + ' oz';
    if (!w || w.startsWith('—')) return '';
    return tr(`PCB 線寬 ${w}（${cur} A, ${oz}, ${amb} °C${rV && rV !== '—' ? ', 壓降 ' + rV : ''}）`,
      `PCB trace ${w} (${cur} A, ${oz}, ${amb} °C${rV && rV !== '—' ? ', ΔV ' + rV : ''})`);
  }
  if (toolboxApp === 'divider') {
    const r1 = txt('#sR1'), r2 = txt('#sR2'), vout = txt('#sVout'), cur = txt('#sI');
    if (!r1 || r1 === '—' || !r2 || r2 === '—') return '';
    return tr(`分壓 ${vout}：R1=${r1}, R2=${r2}${cur && cur !== '—' ? '（I=' + cur + '）' : ''}`,
      `Divider ${vout}: R1=${r1}, R2=${r2}${cur && cur !== '—' ? ' (I=' + cur + ')' : ''}`);
  }
  if (toolboxApp === 'delay-softstart') {
    const k = txt('#stats .card.main .k'), v = txt('#stats .card.main .val'), s = txt('#stats .card.main .s');
    if (!v || v === '—') return '';
    return [k, v, s].filter(Boolean).join(' · ');
  }
  if (toolboxApp === 'units') {
    const src = doc.querySelector('#res li.src .copy')?.dataset.copy?.trim();
    const dst = doc.querySelector('#res li:not(.src) .copy')?.dataset.copy?.trim();
    if (src && dst) return `${src} = ${dst}`;
    const any = [...doc.querySelectorAll('#res li .copy')].map(b => b.dataset.copy?.trim()).filter(Boolean);
    return any[0] || '';
  }
  return '';
}

function applyToolboxResult() {
  const summary = readToolboxSummary();
  if (!summary) {
    if (typeof notify === 'function') notify(tr('目前沒有可填入的計算結果。', 'No calculation result available to apply.'));
    return { ok: false, reason: 'empty' };
  }
  const hasBlock = typeof projectMeta !== 'undefined' && projectMeta.started && blockDesign() && typeof selection !== 'undefined' && selection?.type === 'node';
  const node = hasBlock ? model?.nodes?.find(n => n.id === selection.id) : null;
  if (node) {
    const prev = String(node.note || '').trim();
    node.note = prev ? prev + '\n' + summary : summary;
    if (typeof render === 'function') render();
    if (typeof commit === 'function') commit();
    if (typeof inspector === 'function') inspector();
    if (typeof notify === 'function') notify(tr(`已填入「${node.title || node.id}」備註：${summary}`, `Applied to "${node.title || node.id}" note: ${summary}`));
    return { ok: true, target: node.id, text: summary };
  }
  try { navigator.clipboard?.writeText?.(summary); } catch (e) {}
  if (typeof notify === 'function') notify(tr(`尚未選取方塊，已複製計算結果：${summary}`, `No block selected; copied result: ${summary}`));
  return { ok: true, target: 'clipboard', text: summary };
}

window.afToolboxHost = { get lang() { return EN() ? 'en' : 'zh'; }, close: () => closeToolbox(), applyResult: applyToolboxResult };

// TL5: the window (backdrop, Esc, focus return, inert page — CR13 —, clipboard) is toolWindow() in 79b-tool-window.js
const toolboxWin = toolWindow({ id: 'v2fToolboxScrim', cls: 'is-toolbox', build: d => {
  d.innerHTML = '<div class="v2f-tb-top"><span class="v2f-tb-icon">' + TOOLBOX_ICON + '</span><span class="v2f-tb-title"></span><div class="v2f-tb-tabs" role="tablist"></div><span class="v2f-tb-grow"></span>'
    + '<div class="v2f-tb-actions">'
    + '<button type="button" class="v2f-tb-act v2f-tb-apply" hidden>' + TB_APPLY + '<span></span></button>'
    + '<button type="button" class="v2f-tb-act v2f-tb-pip" aria-pressed="false">' + TB_PIP + '<span></span></button>'
    + '<button type="button" class="v2f-tb-iconbtn v2f-tb-min" hidden>' + TB_MIN + '</button>'
    + '<button type="button" class="v2f-tb-close">' + TB_CLOSE + '</button>'
    + '</div></div><div class="v2f-tb-stage" role="tabpanel"></div>';
  d.querySelector('.v2f-tb-close').addEventListener('click', closeToolbox);
  d.querySelector('.v2f-tb-pip').addEventListener('click', () => setToolboxPip(!toolboxPip));
  d.querySelector('.v2f-tb-min').addEventListener('click', () => setToolboxMin(!toolboxMin));
  d.querySelector('.v2f-tb-apply').addEventListener('click', () => applyToolboxResult());
  // Drag floating PiP window by its title bar
  const top = d.querySelector('.v2f-tb-top');
  top.addEventListener('pointerdown', ev => {
    if (!toolboxPip || ev.button !== 0 || ev.target.closest('button,input,select,a')) return;
    ev.preventDefault();
    const r = d.getBoundingClientRect();
    const ox = ev.clientX - r.left, oy = ev.clientY - r.top;
    d.style.left = r.left + 'px'; d.style.top = r.top + 'px'; d.style.right = 'auto'; d.style.bottom = 'auto';
    d.classList.add('is-dragging');
    const move = e => {
      const maxX = Math.max(0, window.innerWidth - Math.min(d.offsetWidth, 160));
      const maxY = Math.max(0, window.innerHeight - 48);
      d.style.left = Math.max(0, Math.min(maxX, e.clientX - ox)) + 'px';
      d.style.top = Math.max(0, Math.min(maxY, e.clientY - oy)) + 'px';
    };
    const up = () => { d.classList.remove('is-dragging'); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
} });
const toolboxScrim = () => toolboxWin.scrim();
function syncToolboxPipUi() {
  const s = document.getElementById('v2fToolboxScrim'); if (!s) return;
  const d = s.querySelector('.af2-tooldlg.is-toolbox');
  s.classList.toggle('is-pip', toolboxPip);
  d.classList.toggle('is-min', toolboxPip && toolboxMin);
  if (!toolboxPip) { d.style.left = ''; d.style.top = ''; d.style.right = ''; d.style.bottom = ''; d.style.width = ''; d.style.height = ''; }
  toolboxWin.setModal(!toolboxPip);
  const inProject = typeof projectMeta !== 'undefined' && projectMeta.started;
  const pipBtn = s.querySelector('.v2f-tb-pip');
  if (pipBtn) {
    pipBtn.hidden = !inProject;
    pipBtn.setAttribute('aria-pressed', String(toolboxPip));
    pipBtn.querySelector('span').textContent = toolboxPip ? tr('還原視窗', 'Dock') : tr('浮動小窗', 'Float');
    pipBtn.title = toolboxPip ? tr('切回標準大視窗', 'Return to full dialog') : tr('切換為非模態浮動計算機，邊看圖邊算', 'Float as non-modal calculator over canvas');
  }
  const minBtn = s.querySelector('.v2f-tb-min');
  if (minBtn) {
    minBtn.hidden = !toolboxPip;
    minBtn.setAttribute('aria-label', toolboxMin ? tr('展開工具箱', 'Expand toolbox') : tr('收合工具箱', 'Collapse toolbox'));
    minBtn.title = toolboxMin ? tr('展開', 'Expand') : tr('收合為標題列', 'Collapse to title bar');
  }
  syncToolboxApplyBtn();
}
function syncToolboxApplyBtn() {
  const s = document.getElementById('v2fToolboxScrim'); if (!s) return;
  const inProject = typeof projectMeta !== 'undefined' && projectMeta.started;
  const pipBtn = s.querySelector('.v2f-tb-pip');
  if (pipBtn && pipBtn.hidden === inProject) pipBtn.hidden = !inProject;
  const applyBtn = s.querySelector('.v2f-tb-apply');
  if (applyBtn) {
    const inEditor = inProject && blockDesign();
    if (applyBtn.hidden === inEditor) applyBtn.hidden = !inEditor;
    const label = tr('填入方塊', 'Apply');
    const sp = applyBtn.querySelector('span');
    if (sp && sp.textContent !== label) sp.textContent = label;
    applyBtn.title = tr('將目前計算結果填入選取方塊的備註（未選取時複製）', 'Insert current calculation into selected block note (or copy)');
  }
}
function setToolboxPip(on) {
  toolboxPip = !!on;
  if (!toolboxPip) toolboxMin = false;
  toolboxScrim();
  syncToolboxPipUi();
}
function setToolboxMin(on) {
  toolboxMin = toolboxPip && !!on;
  syncToolboxPipUi();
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
    // TB12: with more apps than fit (narrow window, floating PiP) the tabs scroll in one row: the wheel scrolls them
    // sideways and a faded edge shows there is more
    tabs.addEventListener('scroll', syncToolboxTabEdges, { passive: true });
    tabs.addEventListener('wheel', ev => { if (tabs.scrollWidth <= tabs.clientWidth || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return; ev.preventDefault(); tabs.scrollLeft += ev.deltaY; }, { passive: false });
    new ResizeObserver(syncToolboxTabEdges).observe(tabs);
    tabs.addEventListener('keydown', ev => { // ←/→/Home/End move between apps (tab pattern)
      const list = [...tabs.children], i = list.indexOf(document.activeElement); if (i < 0) return;
      const j = ev.key === 'ArrowRight' ? (i + 1) % list.length : ev.key === 'ArrowLeft' ? (i - 1 + list.length) % list.length : ev.key === 'Home' ? 0 : ev.key === 'End' ? list.length - 1 : -1;
      if (j < 0) return; ev.preventDefault(); list[j].focus(); showToolboxApp(list[j].dataset.app);
    });
  }
  for (const b of tabs.children) { const a = TOOLBOX_APPS.find(x => x.id === b.dataset.app); b.querySelector('.v2f-tb-app-name').textContent = tr(...a.name); b.title = tr(...a.desc); }
  syncToolboxPipUi();
}
function syncToolboxTabEdges() {
  const tabs = document.querySelector('#v2fToolboxScrim .v2f-tb-tabs'); if (!tabs) return;
  const l = tabs.scrollLeft > 1, r = tabs.scrollLeft + tabs.clientWidth < tabs.scrollWidth - 1;
  if (tabs.classList.contains('is-more-l') !== l) tabs.classList.toggle('is-more-l', l);
  if (tabs.classList.contains('is-more-r') !== r) tabs.classList.toggle('is-more-r', r);
}
function showToolboxTab(b) {
  const tabs = b?.parentElement; if (!tabs || tabs.scrollWidth <= tabs.clientWidth) return syncToolboxTabEdges();
  const pad = 28, l = b.offsetLeft - tabs.offsetLeft, r = l + b.offsetWidth;
  if (l - pad < tabs.scrollLeft) tabs.scrollLeft = Math.max(0, l - pad); else if (r + pad > tabs.scrollLeft + tabs.clientWidth) tabs.scrollLeft = r + pad - tabs.clientWidth;
  syncToolboxTabEdges();
}
function showToolboxApp(id) {
  const s = toolboxScrim(), a = TOOLBOX_APPS.find(x => x.id === id) || TOOLBOX_APPS[0]; toolboxApp = a.id;
  for (const b of s.querySelectorAll('.v2f-tb-app')) { const on = b.dataset.app === a.id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) requestAnimationFrame(() => showToolboxTab(b)); }
  const stage = s.querySelector('.v2f-tb-stage'); let f = stage.querySelector(`iframe[data-app="${a.id}"]`);
  if (!f) {
    f = toolboxWin.frame({ 'data-app': a.id });
    f.addEventListener('load', () => { try { f.contentWindow?.afSetLang?.(EN() ? 'en' : 'zh'); } catch (e) { /* ignore */ } });
    const cached = window.afEmbeds?.get(a.embed);
    if (cached != null) {
      f.srcdoc = withFonts(cached);   // FP4: the App's font (55a)
      stage.append(f);
    } else {
      f.hidden = true;
      f.dataset.v2fLoading = '1';
      stage.append(f);
      afLoadEmbed(a.embed).then(html => {
        if (!f.isConnected) return;
        delete f.dataset.v2fLoading;
        f.srcdoc = withFonts(html);
        f.hidden = toolboxApp !== a.id;
      }).catch(() => {});
    }
  }
  f.title = tr(...a.name); stage.setAttribute('aria-label', tr(...a.name));
  for (const x of stage.querySelectorAll('iframe')) x.hidden = x !== f || !!x.dataset.v2fLoading;
  try { f.contentWindow?.afSetLang?.(EN() ? 'en' : 'zh'); } catch (e) { /* ignore */ }
  return f;
}
function openToolbox(id, opts = {}) {
  const s = toolboxScrim();
  // Always open modal on the Start screen (no active diagram); in the editor, allow caller option or preserve choice
  if (!(typeof projectMeta !== 'undefined' && projectMeta.started)) toolboxPip = false;
  else if (typeof opts.pip === 'boolean') toolboxPip = opts.pip;
  toolboxMin = false;
  toolboxTexts();
  const f = showToolboxApp(id || toolboxApp);
  toolboxWin.open();
  syncToolboxPipUi();
  requestAnimationFrame(() => { try { s.querySelector('.v2f-tb-app[aria-selected=true]')?.focus(); } catch (e) { /* ignore */ } });
  return f;
}
function closeToolbox() { toolboxMin = false; toolboxWin.close(); }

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
  // FP2: the start board shows icon and name only; the description becomes the tile's tooltip
  for (const t of document.querySelectorAll('.af2-tools-home.is-board .af2-tool-tile')) { const d = t.querySelector('.af2-tool-short')?.textContent.trim() || ''; if (t.title !== d) t.title = d; }
  for (const b of document.querySelectorAll('.af2-tool-entry.is-toolbox')) { const n = tr(...TOOLBOX.name), sp = b.querySelector('span'); if (sp && sp.textContent !== n) { sp.textContent = n; b.setAttribute('aria-label', n); b.dataset.tip = n + ' — ' + tr(...TOOLBOX.desc); } }
}
onBodyChange(() => { toolboxEntries(); if (toolboxWin.isOpen()) syncToolboxApplyBtn(); });
new MutationObserver(() => { const s = document.getElementById('v2fToolboxScrim'); if (s && !s.hidden) { toolboxTexts(); showToolboxApp(toolboxApp); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
toolboxEntries();
{ const css = document.createElement('style'); css.textContent =
  '.af2-tool-entry.is-toolbox svg{color:#5E4FA8!important}.af2-tool-tile.is-toolbox .af2-tool-tile-icon{background:#EEEBF8;color:#5E4FA8}.af2-tool-tile.is-toolbox:hover{border-color:#C3BBE6!important;box-shadow:0 4px 14px -6px rgba(94,79,168,.28)!important}' +
  // seven cards on the start board (FP2, user 2026-12-17: 「小工具版面佔據架構圖設計說明動畫, 取消小工具說明. 把小工具改成一排
  // 7個」): one row of seven, icon and name only (the description stays in the tile's tooltip), so the panel is short
  // and the preview above it keeps its room (AU13 measures the panel). UX13: the board (not the window) decides, since
  // the board is only the right half of the start screen: three per row when it is narrower than 760 px, the last card
  // centred; two per row below 300 px
  '.af2-board{container-type:inline-size}' +
  '.af2-tools-home.is-board{grid-template-columns:repeat(7,minmax(0,1fr))!important;width:min(1180px,calc(100% - 48px))!important}' +
  '.af2-tools-home.is-board .af2-tool-short,.af2-tools-home.is-board .af2-tool-long{display:none!important}' +
  '.af2-tools-home.is-board .af2-tool-tile{padding:12px!important}' +
  '@container (max-width:760px){.af2-tools-home.is-board{grid-template-columns:repeat(6,minmax(0,1fr))!important}.af2-tools-home.is-board>.af2-tool-tile{grid-column:span 2}.af2-tools-home.is-board>.af2-tool-tile:nth-child(7 of .af2-tool-tile):last-child{grid-column:3/span 2}.af2-tools-home.is-board .af2-tool-tile{padding:10px 12px!important}}' +
  '@container (max-width:300px){.af2-tools-home.is-board{grid-template-columns:repeat(2,minmax(0,1fr))!important}.af2-tools-home.is-board>.af2-tool-tile,.af2-tools-home.is-board>.af2-tool-tile:nth-child(n of .af2-tool-tile){grid-column:auto!important}}' +
  // the toolbox window: title bar, app list, app
  '.af2-tooldlg.is-toolbox{display:flex;flex-direction:column;background:#F3F5F8}' +
  '.v2f-tb-top{height:56px;flex:none;display:flex;align-items:center;gap:8px;padding:0 12px 0 18px;background:#fff;border-bottom:1px solid #E1E7EE}' +
  '.v2f-tb-icon{width:28px;height:28px;border-radius:7px;display:grid;place-items:center;background:#EEEBF8;color:#5E4FA8;flex:none}.v2f-tb-icon svg{width:16px;height:16px}' +
  '.v2f-tb-title{font-size:16px;font-weight:700;letter-spacing:-.2px;color:#14202C;white-space:nowrap;padding-right:14px;margin-right:4px;border-right:1px solid #E1E7EE;line-height:28px}.v2f-tb-grow{flex:1}' +
  '.v2f-tb-actions{display:inline-flex;align-items:center;gap:6px;flex:none;margin-left:auto}' +
  '.v2f-tb-act{display:inline-flex!important;align-items:center;gap:5px;height:30px!important;min-height:0!important;padding:0 10px!important;border:1px solid #D3DCE6!important;border-radius:7px!important;background:#F8FAFC!important;color:#2C3E50!important;font:600 12px/1 inherit!important;cursor:pointer;white-space:nowrap;flex:none;box-shadow:none!important}' +
  '.v2f-tb-act:hover{background:#EEF3F8!important;border-color:#B5C5D6!important;color:#14202C!important}.v2f-tb-act[aria-pressed=true]{background:#E7EFF7!important;border-color:#2B5C8A!important;color:#1E4A73!important}' +
  '.v2f-tb-act svg{width:14px!important;height:14px!important;flex:none}' +
  '.v2f-tb-apply{border-color:#B7D4C5!important;background:#EEF8F2!important;color:#1D6B43!important}.v2f-tb-apply:hover{background:#E0F3E8!important;border-color:#82B89B!important}' +
  '.v2f-tb-iconbtn,.v2f-tb-close{width:32px!important;height:32px!important;min-width:0!important;padding:0!important;display:inline-grid!important;place-items:center;border:0!important;border-radius:6px!important;background:transparent!important;cursor:pointer;color:#5B6B7C!important;flex:none}.v2f-tb-iconbtn:hover,.v2f-tb-close:hover{background:#EEF2F6!important;color:#14202C!important}.v2f-tb-iconbtn svg,.v2f-tb-close svg{width:18px!important;height:18px!important}' +
  '.v2f-tb-act[hidden],.v2f-tb-iconbtn[hidden],#v2fToolboxScrim[hidden]{display:none!important}' +
  // Floating non-modal PiP mode: transparent click-through scrim, corner-docked draggable & resizable panel
  '#v2fToolboxScrim.is-pip:not([hidden]){background:transparent!important;backdrop-filter:none!important;pointer-events:none!important;padding:0!important;display:block!important}' +
  '#v2fToolboxScrim.is-pip .af2-tooldlg.is-toolbox{position:fixed!important;right:18px;bottom:42px;width:min(820px,calc(100vw - 36px));height:min(540px,calc(100vh - 96px));min-width:420px;min-height:280px;max-width:calc(100vw - 24px);max-height:calc(100vh - 64px);resize:both;overflow:hidden;pointer-events:auto!important;border-radius:12px!important;border:1px solid #B8C6D6!important;box-shadow:0 18px 48px -12px rgba(15,24,33,.34),0 4px 12px -2px rgba(15,24,33,.14)!important}' +
  '#v2fToolboxScrim.is-pip .v2f-tb-top{cursor:grab;user-select:none;height:auto;min-height:44px;padding:6px 10px;gap:6px;flex-wrap:nowrap}' +
  '#v2fToolboxScrim.is-pip .v2f-tb-icon,#v2fToolboxScrim.is-pip .v2f-tb-title,#v2fToolboxScrim.is-pip .v2f-tb-grow{display:none}' +
  '#v2fToolboxScrim.is-pip .v2f-tb-app{height:26px!important;padding:0 7px 0 5px!important;gap:4px;font-size:12px!important}' +
  '#v2fToolboxScrim.is-pip .v2f-tb-app-icon{width:16px;height:16px}#v2fToolboxScrim.is-pip .v2f-tb-app-icon svg{width:11px;height:11px}' +
  '#v2fToolboxScrim.is-pip .v2f-tb-actions{gap:4px}' +
  '#v2fToolboxScrim.is-pip .v2f-tb-act{height:26px!important;padding:0 8px!important;gap:4px}' +
  '#v2fToolboxScrim.is-pip .v2f-tb-iconbtn,#v2fToolboxScrim.is-pip .v2f-tb-close{width:26px!important;height:26px!important}' +
  '#v2fToolboxScrim.is-pip .af2-tooldlg.is-dragging .v2f-tb-top{cursor:grabbing}' +
  '#v2fToolboxScrim.is-pip .af2-tooldlg.is-dragging iframe{pointer-events:none!important}' +
  '#v2fToolboxScrim.is-pip .af2-tooldlg.is-min{height:auto!important;min-height:44px!important;resize:none!important}' +
  '#v2fToolboxScrim.is-pip .af2-tooldlg.is-min .v2f-tb-stage{display:none!important}' +
  // app tabs: the segmented look of the tools' own tabs (Gamma Tuner), each with its icon; they scroll when there are many
  '.v2f-tb-tabs{display:flex;gap:2px;background:#EEF2F6;border-radius:9px;padding:3px;min-width:0;flex:0 1 auto;overflow-x:auto;scrollbar-width:none}.v2f-tb-tabs::-webkit-scrollbar{display:none}' +
  '.v2f-tb-tabs.is-more-r{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent)}' +
  '.v2f-tb-tabs.is-more-l{-webkit-mask-image:linear-gradient(90deg,transparent,#000 36px);mask-image:linear-gradient(90deg,transparent,#000 36px)}' +
  '.v2f-tb-tabs.is-more-l.is-more-r{-webkit-mask-image:linear-gradient(90deg,transparent,#000 36px,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,transparent,#000 36px,#000 calc(100% - 36px),transparent)}' +
  '.v2f-tb-app{display:inline-flex!important;align-items:center;gap:7px;height:30px!important;min-height:0!important;padding:0 12px 0 8px!important;border:0!important;border-radius:7px!important;background:none!important;cursor:pointer;color:#4A5B6C!important;font:500 13px/1 inherit!important;white-space:nowrap;flex:none;box-shadow:none!important}' +
  '.v2f-tb-app:hover{color:#14202C!important;background:rgba(255,255,255,.55)!important}.v2f-tb-app[aria-selected=true]{background:#fff!important;color:#14202C!important;font-weight:600!important;box-shadow:0 1px 2px rgba(15,24,33,.12)!important}' +
  '.v2f-tb-app:focus-visible,.v2f-tb-close:focus-visible,.v2f-tb-act:focus-visible,.v2f-tb-iconbtn:focus-visible{outline:2px solid #2B5C8A;outline-offset:1px}' +
  '.v2f-tb-app-icon{width:20px;height:20px;border-radius:5px;display:grid;place-items:center;background:#F4EADC;color:#7A4A12;flex:none}.v2f-tb-app-icon svg{width:13px;height:13px}' +
  '.v2f-tb-stage{flex:1;min-width:0;min-height:0;position:relative}.v2f-tb-stage iframe{position:absolute;inset:0}' +
  '@media (max-width:640px){.v2f-tb-top{padding:0 8px 0 12px;gap:8px}.v2f-tb-icon{display:none}.v2f-tb-title{padding-right:10px}}';
  document.head.append(css); }
window.afToolbox = { open: openToolbox, close: closeToolbox, isOpen: toolboxWin.isOpen, setPip: setToolboxPip, isPip: () => toolboxPip, setMinimized: setToolboxMin, applyResult: applyToolboxResult, readSummary: readToolboxSummary, apps: () => TOOLBOX_APPS.map(a => a.id), frame: id => document.querySelector(`#v2fToolboxScrim iframe[data-app="${id || toolboxApp}"]`) };
