/**
 * @patch UX3
 * @title 編輯畫面也能開小工具：上方列「小工具」選單（Tool Box 的小應用與其他工具），Ctrl+K 搜「PCB」「分壓」「EDID」等也找得到
 * @layer shell
 * @anchor editor .af2-appbar .af2-actions
 * @anchor start .af2-start-top .af2-tool-entry
 */
/* UX3 (critique 2026-12-08 T1): the tools were only on the start screen. With a project open the only way back was
 * 新建, and Ctrl+K answered 「找不到「PCB」」. Now the editor's top bar has a 「小工具」 menu and the command palette
 * lists matching tools under 小工具 (click, or Enter / ↑ ↓ when no command matches).
 * The shell's own tools (RSI BOM, EDID, Hex/Bin, Pattern) open through the shell's start-screen buttons; their click
 * handlers are kept when the start screen is first shown (React props of .af2-tool-entry), since the shell offers no
 * other way to open them. A tool whose handler was never seen is left out of the menu. */
const shellToolOpen = {};
function grabShellTools() {
  for (const e of document.querySelectorAll('.af2-start-top .af2-tool-entry')) {
    const id = [...e.classList].find(c => c.startsWith('is-'))?.slice(3);
    if (!id || shellToolOpen[id] || ['toolbox', 'gamma', 'fpc'].includes(id)) continue;
    const k = Object.keys(e).find(x => x.startsWith('__reactProps'));
    if (k && typeof e[k]?.onClick === 'function') shellToolOpen[id] = e[k].onClick;
  }
}
const EDITOR_TOOLS = [
  { id: 'pcb-trace', group: 'box', name: ['PCB 線寬計算', 'PCB trace width'], kw: 'pcb trace width copper ipc 線寬 銅厚 電流 壓降', run: () => window.afToolbox?.open('pcb-trace') },
  { id: 'divider', group: 'box', name: ['電阻分壓／回授計算', 'Resistor divider'], kw: 'resistor divider feedback vfb e24 e96 standard value 分壓 回授 電阻 標準值 串聯 並聯', run: () => window.afToolbox?.open('divider') },
  { id: 'units', group: 'box', name: ['單位換算', 'Unit converter'], kw: 'unit convert mil mm oz awg 換算 單位', run: () => window.afToolbox?.open('units') },
  { id: 'delay-softstart', group: 'box', name: ['RC 延遲／軟啟動計算', 'RC delay / soft-start'], kw: 'rc delay enable reset soft start inrush load switch 延遲 軟啟動 湧浪 上電', run: () => window.afToolbox?.open('delay-softstart') },
  { id: 'lcd-bandwidth', group: 'box', name: ['LCD 介面頻寬計算', 'LCD interface bandwidth'], kw: 'lcd lvds edp bandwidth pixel clock pclk lane link rate 頻寬 像素時脈 介面', run: () => window.afToolbox?.open('lcd-bandwidth') },
  { id: 'tddi-touch', group: 'box', name: ['TDDI 觸控設計評估', 'TDDI touch evaluator'], kw: 'tddi touch sensor matrix pitch ppi source mux node 觸控 感測 節點 間距 源極', run: () => window.afToolbox?.open('tddi-touch') },
  { id: 'bom', group: 'app', name: ['RSI BOM Converter', 'RSI BOM Converter'], kw: 'rsi bom excel 料表', run: () => shellToolOpen.bom?.() },
  { id: 'edid', group: 'app', name: ['EDID Generator', 'EDID Generator'], kw: 'edid timing 時序', run: () => shellToolOpen.edid?.() },
  { id: 'hex', group: 'app', name: ['Hex/Bin Editor & Compare', 'Hex/Bin Editor & Compare'], kw: 'hex bin compare 比對 燒錄', run: () => shellToolOpen.hex?.() },
  { id: 'pg', group: 'app', name: ['Pattern Generator', 'Pattern Generator'], kw: 'pattern 測試圖樣 灰階', run: () => shellToolOpen.pg?.() },
  { id: 'gamma', group: 'app', name: ['Gamma Tuner', 'Gamma Tuner'], kw: 'gamma vlc 灰階 曲線', run: () => window.afGamma?.open() },
  { id: 'fpc-pinout', group: 'app', name: ['FPC Pinout Planner', 'FPC Pinout Planner'], kw: 'fpc pinout pad ilb olb bump cog cof fan-out 腳位 排 pin 扇出 走線', run: () => window.afFpc?.open() },
];
const toolAvailable = t => t.group === 'box' ? !!window.afToolbox : t.id === 'gamma' ? !!window.afGamma : t.id === 'fpc-pinout' ? !!window.afFpc : !!shellToolOpen[t.id];
const TOOLS_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/></svg>';

// --- top bar: 「小工具」 menu
let toolsMenu = null, toolsBtn = null;
function closeToolsMenu(focusBack) { if (!toolsMenu) return; toolsMenu.remove(); toolsMenu = null; toolsBtn?.setAttribute('aria-expanded', 'false'); if (focusBack) toolsBtn?.focus(); }
function openToolsMenu() {
  grabShellTools(); closeToolsMenu();
  const m = document.createElement('div'); m.className = 'af2-menu v2f-tools-menu'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', tr('小工具', 'Tools'));
  const row = t => `<button type="button" role="menuitem" class="af2-menu-item" data-tool="${t.id}">${t.name[EN() ? 1 : 0].replace(/&/g, '&amp;')}</button>`;
  const box = EDITOR_TOOLS.filter(t => t.group === 'box' && toolAvailable(t)), app = EDITOR_TOOLS.filter(t => t.group === 'app' && toolAvailable(t));
  m.innerHTML = (box.length ? `<div class="v2f-tools-sec">Tool Box</div>${box.map(row).join('')}` : '') + (app.length ? `<div class="v2f-tools-sec">${tr('其他工具', 'Other tools')}</div>${app.map(row).join('')}` : '');
  document.body.append(m);
  const r = toolsBtn.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px'; m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px';
  toolsMenu = m; toolsBtn.setAttribute('aria-expanded', 'true');
  // VS29: the focus goes back to 小工具 before the tool opens, so the window takes the button as its opener and returns
  // the focus there when it closes (it took the menu item, removed with the menu, and the focus fell to the page)
  m.addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (!b) return; closeToolsMenu(true); EDITOR_TOOLS.find(t => t.id === b.dataset.tool)?.run(); });
  m.addEventListener('keydown', e => {
    const items = [...m.querySelectorAll('[role=menuitem]')], i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeToolsMenu(true); }
    else if (e.key === 'Tab') closeToolsMenu();
  });
  m.querySelector('[role=menuitem]')?.focus();
}
document.addEventListener('pointerdown', e => { if (toolsMenu && !toolsMenu.contains(e.target) && !toolsBtn?.contains(e.target)) closeToolsMenu(); }, true);
function toolsButton() {
  const bar = document.querySelector('.af2-appbar .af2-actions'); if (!bar || bar.querySelector('.v2f-tools-btn')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'af2-btn ghost v2f-tools-btn'; b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
  b.innerHTML = TOOLS_ICON + '<span></span>';
  b.addEventListener('click', () => toolsMenu ? closeToolsMenu() : openToolsMenu());
  bar.prepend(b); toolsBtn = b; toolsTexts();
}
function toolsTexts() { for (const b of document.querySelectorAll('.v2f-tools-btn')) { const sp = b.querySelector('span'), t = tr('小工具', 'Tools'); if (sp.textContent !== t) sp.textContent = t; /* only when it changes: the observer below would see its own edit */ b.setAttribute('aria-label', tr('小工具', 'Tools')); b.title = tr('小工具：PCB 線寬、分壓、單位換算、EDID…', 'Tools: PCB trace width, divider, units, EDID…'); } }

// --- command palette: matching tools under 「小工具」
function paletteTools() {
  const pal = document.querySelector('.af2-palette'), input = pal?.querySelector('.af2-pal-input input'); if (!pal || !input) return;
  let sec = pal.querySelector('.v2f-pal-tools');
  const q = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  grabShellTools();
  const hits = q.length ? EDITOR_TOOLS.filter(t => toolAvailable(t) && q.every(w => `${t.name.join(' ')} ${t.kw}`.toLowerCase().includes(w))) : [];
  if (!hits.length) { sec?.remove(); return; }
  if (!sec) { sec = document.createElement('div'); sec.className = 'v2f-pal-tools'; sec.setAttribute('role', 'group'); pal.querySelector('.af2-pal-list')?.after(sec); }
  const sig = hits.map(t => t.id).join() + '|' + (EN() ? 'en' : 'zh'); if (sec.dataset.sig === sig) return; sec.dataset.sig = sig;
  sec.setAttribute('aria-label', tr('小工具', 'Tools'));
  sec.innerHTML = `<div class="af2-pal-sec">${tr('小工具', 'Tools')}</div>` + hits.map((t, i) => `<div class="af2-pal-row v2f-pal-tool${i ? '' : ' is-first'}" role="button" tabindex="-1" data-tool="${t.id}"><span class="af2-pal-icon" aria-hidden="true">${TOOLS_ICON}</span><span class="af2-pal-label">${t.name[EN() ? 1 : 0].replace(/&/g, '&amp;')}</span></div>`).join('');
}
function runPaletteTool(id) {
  const input = document.querySelector('.af2-palette .af2-pal-input input');
  input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));   // closes the palette the way Esc does
  requestAnimationFrame(() => EDITOR_TOOLS.find(t => t.id === id)?.run());
}
document.addEventListener('click', e => { const r = e.target.closest?.('.v2f-pal-tool'); if (r) { e.preventDefault(); runPaletteTool(r.dataset.tool); } }, true);
// Enter / ↑ ↓ reach the tools only when the palette itself found nothing
document.addEventListener('keydown', e => {
  const pal = document.querySelector('.af2-palette'), sec = pal?.querySelector('.v2f-pal-tools');
  if (!sec || !pal.querySelector('.af2-pal-empty') || !e.target.closest?.('.af2-pal-input')) return;
  const rows = [...sec.querySelectorAll('.v2f-pal-tool')], i = rows.findIndex(r => r.classList.contains('is-active'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); const n = (Math.max(i, 0) + (i < 0 ? 0 : e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; rows.forEach((r, k) => r.classList.toggle('is-active', k === n)); }
  else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); runPaletteTool((rows[i] || rows[0]).dataset.tool); }
}, true);
document.addEventListener('input', e => { if (e.target.closest?.('.af2-palette')) paletteTools(); }, true);

{
  const css = document.createElement('style');
  css.textContent = '.v2f-tools-menu{min-width:220px}.v2f-tools-sec{padding:8px 10px 4px;font-size:12px;font-weight:600;color:#5B6B7C}' +
    '.v2f-pal-tools{padding:0 8px 8px}.v2f-pal-tool:hover,.v2f-pal-tool.is-active{background:#EEF2F6}';
  document.head.append(css);
}
onBodyChange(() => { grabShellTools(); toolsButton(); toolsTexts(); paletteTools(); });
grabShellTools(); toolsButton();
window.afEditorTools = { list: () => EDITOR_TOOLS.filter(toolAvailable).map(t => t.id), open: openToolsMenu, close: closeToolsMenu };
