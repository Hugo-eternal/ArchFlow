/**
 * @patch IS1b
 * @title 魚骨圖在殼層的位置：編輯時以 iframe 蓋住編輯區（比照流程圖），起始畫面卡片圖示、預覽與範本說明，狀態列顯示魚骨圖與原因數
 * @layer shell
 * @anchor start .af2-types
 * @anchor start .af2-board .af2-board-stage
 * @anchor editor .layout
 * @embed FISH_HTML legacy/tools/fishbone.html
 */
/* IS1 (2026-12-09). The shell knows only its own design types, so the fishbone design is placed the way the shell places
 * the flowchart: while a fishbone design is open, body gets .af2-fish and the editor page (legacy/tools/fishbone.html)
 * fills .layout in an iframe (the toolbar, panels and canvas underneath are hidden). The page reads and writes the
 * design through window.afFishHost (56c); when another design is opened or a file is loaded, the page is told to
 * reload. Start screen: the card (drawn by the shell from the V1 card of 56c) gets a fishbone icon; with it chosen the
 * preview is a small fishbone, drawn in like the shell's own previews (IS5), and the template list is replaced by one line saying what 範本 / 空白設計 gives. The status
 * bar says 魚骨圖 and counts the causes. IS3: in a fishbone design the top bar's 匯出 opens the editor's export dialog. */
const FISH_ICON = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h16"/><path d="M18 8.5 22 12l-4 3.5z"/><path d="M6 12 4 8M10 12 8 8M14 12l-2-4M6 12l-2 4M10 12l-2 4M14 12l-2 4"/></svg>';
const FISH = { last: null, pendingExport: false };
const fishStart = () => !document.getElementById('startScreen')?.hidden;
const fishChosen = () => fishStart() && document.querySelector('#startScreen [name=projectType]:checked')?.value === 'fishbone';
const fishActive = () => !fishStart() && typeof currentDesign === 'function' && currentDesign()?.type === 'fishbone';
function fishWithFonts(html) {
  // the app's own fonts, so the page looks like the rest of ArchFlow
  const fonts = document.getElementById('af2-fonts')?.textContent || '';
  return html.replace('</head>', () => `<style>${fonts}</style></head>`);
}
function fishPage() {
  const cached = window.afEmbeds?.get('FISH_HTML');
  return cached == null ? '' : fishWithFonts(cached);
}
async function fishPageAsync() { return fishWithFonts(await afLoadEmbed('FISH_HTML')); }
function fishSync() {
  const on = fishActive();
  if (document.body.classList.contains('af2-fish') !== on) document.body.classList.toggle('af2-fish', on);
  const layout = document.querySelector('.layout');
  let frame = document.getElementById('af2-fish-frame');
  if (on && !frame && layout) {
    frame = document.createElement('iframe'); frame.id = 'af2-fish-frame'; frame.className = 'af2-fish-frame';
    frame.title = tr('魚骨圖編輯器', 'Fishbone editor'); frame.setAttribute('allow', 'clipboard-read *; clipboard-write *');   // EX1: a srcdoc frame from file:// needs the * form
    frame.addEventListener('load', () => {
      const api = frame.contentWindow?.afFishApi;
      if (FISH.pendingExport && fishActive() && api?.openExport) {
        FISH.pendingExport = false;
        try { api.openExport(); } catch (err) {}
      }
    });
    FISH.last = { id: activeDesignId, model };
    layout.append(frame);
    const cached = window.afEmbeds?.get('FISH_HTML');
    if (cached != null) frame.srcdoc = fishWithFonts(cached);
    else afLoadEmbed('FISH_HTML').then(html => { if (frame.isConnected) frame.srcdoc = fishWithFonts(html); });
  } else if (on && frame) {
    // another design, or a file opened: the page loads the current one
    if (!FISH.last || FISH.last.id !== activeDesignId || FISH.last.model !== model) {
      FISH.last = { id: activeDesignId, model };
      try { frame.contentWindow.afFishApi?.reload(); } catch (e) {}
    }
  }
  fishStatus(on);
  fishStartScreen();
}
function fishStatus(on) {
  if (!on) return;
  const kind = document.querySelector('.af2-status-kind'), stats = document.querySelector('.af2-status-stats');
  const t = [...(kind?.childNodes || [])].reverse().find(n => n.nodeType === 3 && n.nodeValue.trim());
  const label = tr('魚骨圖', 'Fishbone');
  if (t && t.nodeValue !== label) t.nodeValue = label;
  const fb = model.fishbone, all = fb ? fb.cats.flatMap(c => c.causes) : [], roots = all.filter(x => x.status === 'root').length;
  const s = tr(all.length + ' 個原因 · ' + roots + ' 個確認根因', all.length + ' causes · ' + roots + ' root causes');
  if (stats && stats.textContent !== s) stats.textContent = s;
}
function fishStartScreen() {
  const card = document.querySelector('.af2-types .af2-type[data-kind="fishbone"] .af2-type-icon');
  if (card && !card.querySelector('.v2f-fish-icon')) card.innerHTML = FISH_ICON.replace('<svg ', '<svg class="v2f-fish-icon" ');
  const chosen = fishChosen(), board = document.querySelector('.af2-board'), stage = board?.querySelector('.af2-board-stage');
  if (chosen && window.afEmbeds?.get('FISH_HTML') == null) afLoadEmbed('FISH_HTML').catch(() => {});
  if (board && board.classList.contains('v2f-fish-pv') !== chosen) board.classList.toggle('v2f-fish-pv', chosen);
  if (stage) {
    const mine = stage.querySelector(':scope > svg.v2f-fpv');
    if (!chosen) mine?.remove(); else if (!mine) stage.append(fishPreviewSvg());
  }
  // the template list: one line about what 範本 / 空白設計 gives
  const choices = document.querySelector('.af2-start-form .af2-choices');
  let note = document.querySelector('.af2-start-form .v2f-fish-start');
  if (choices && !note) { note = document.createElement('p'); note.className = 'v2f-fish-start'; choices.before(note); }
  if (note) {
    if (note.hidden !== !chosen) note.hidden = !chosen;
    const ex = document.getElementById('startExamples')?.checked !== false;
    const t = ex ? tr('範例：「低溫冷啟動時畫面閃爍」的 8D 根因分析（6 個分類、14 個原因，其中 2 個確認根因）。', 'Example: the 8D root-cause analysis of "screen flickers at a cold start" (6 categories, 14 causes, 2 root causes).')
      : tr('空白：車用顯示器的 6 個分類（電源、訊號／介面、面板／背光、韌體、機構／環境、製程／供應商），尚無原因。', 'Blank: the 6 automotive display categories (power, signal / interface, panel / backlight, firmware, mechanics / environment, process / supplier), no causes yet.');
    if (note.textContent !== t) note.textContent = t;
  }
}
function fishPreviewSvg() {
  // drawn in like the shell's own previews: the spine, the bones one by one, the category labels, the causes, the head
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 530 360'); svg.setAttribute('class', 'af2-schematic v2f-fpv');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', tr('魚骨圖預覽：問題在右，原因依分類排在左側的骨幹上', 'Fishbone preview: the problem on the right, causes by category on the bones'));
  const cats = [[tr('電源', 'Power'), 130, true], [tr('訊號', 'Signal'), 270, true], [tr('韌體', 'Firmware'), 130, false], [tr('機構', 'Mechanics'), 270, false]];
  const d = ms => `style="--d:${ms}ms"`;
  let s = `<line x1="30" y1="180" x2="390" y2="180" pathLength="1" class="v2f-fpv-spine v2f-fpv-draw" ${d(0)}/><path d="M388 171L402 180L388 189z" class="v2f-fpv-arrow v2f-fpv-in" ${d(380)}/>`;
  cats.forEach(([name, x, up], i) => {
    const oy = up ? 70 : 290, ox = x - 50, t = 260 + i * 110;
    s += `<line x1="${x}" y1="180" x2="${ox}" y2="${oy}" pathLength="1" class="v2f-fpv-bone v2f-fpv-draw" ${d(t)}/>`
      + `<g class="v2f-fpv-in" ${d(t + 220)}><rect x="${ox - 36}" y="${up ? oy - 26 : oy + 4}" width="72" height="22" rx="5" class="v2f-fpv-cat"/><text x="${ox}" y="${up ? oy - 11 : oy + 19}" text-anchor="middle" class="v2f-fpv-cat-t">${name}</text></g>`;
    for (let k = 0; k < 2; k++) {
      const y = up ? 105 + k * 34 : 255 - k * 34, bx = ox + (Math.abs(y - oy) / 110) * 50, root = i === 0 && k === 0;
      s += `<g class="v2f-fpv-in" ${d(t + 320 + k * 90)}><line x1="${bx - 14}" y1="${y}" x2="${bx}" y2="${y}" class="${root ? 'v2f-fpv-root' : 'v2f-fpv-c'}"/><rect x="${bx - 72}" y="${y - 5}" width="52" height="8" rx="4" class="${root ? 'v2f-fpv-rootbar' : 'v2f-fpv-bar'}"/></g>`;
    }
  });
  s += `<g class="v2f-fpv-in" ${d(980)}><rect x="408" y="140" width="100" height="80" rx="9" class="v2f-fpv-head"/><text x="420" y="163" class="v2f-fpv-head-l">${tr('問題', 'Problem')}</text><rect x="420" y="176" width="76" height="8" rx="4" class="v2f-fpv-bar"/><rect x="420" y="192" width="52" height="8" rx="4" class="v2f-fpv-bar"/></g>`;
  svg.innerHTML = s;
  return svg;
}
{
  const css = document.createElement('style');
  css.textContent = `.af2-fish .layout{position:relative}
.af2-fish .layout>:not(.af2-fish-frame){visibility:hidden!important;pointer-events:none!important}
.af2-fish-frame{display:none;position:absolute;inset:0;width:100%;height:100%;border:0;background:#F5F7FB;z-index:5}
.af2-fish .af2-fish-frame{display:block}
body.af2-fish #af2-cmdbar,body.af2-fish .rf-ribbon,body.af2-fish .gg-bar,body.af2-fish .af2-selbar,body.af2-fish .af2-tips{display:none!important}
.af2-start-form .v2f-fish-start{margin:10px 0 0;padding:10px 12px;border:1px solid #DCE3EC;border-radius:8px;background:#fff;font-size:13px;color:#33414F;line-height:1.5}
.af2-start-form .v2f-fish-start[hidden],.af2-board:not(.v2f-fish-pv) svg.v2f-fpv{display:none!important}
.af2-start-form:has(.v2f-fish-start:not([hidden])) .af2-choices{display:none!important}
.af2-board.v2f-fish-pv .af2-board-stage>svg:not(.v2f-fpv){display:none!important}
.af2-board.v2f-fish-pv figcaption>:not(:first-child){display:none!important}
svg.v2f-fpv{font-family:var(--af-ui,inherit)}
.v2f-fpv-spine{stroke:#14202C;stroke-width:3}.v2f-fpv-arrow{fill:#14202C}.v2f-fpv-bone{stroke:#14202C;stroke-width:2}
.v2f-fpv-cat{fill:#1E4A73}.v2f-fpv-cat-t{font-size:11.5px;font-weight:700;fill:#fff}
.v2f-fpv-c{stroke:#14202C;stroke-width:1.2}.v2f-fpv-root{stroke:#B8321F;stroke-width:2}
.v2f-fpv-bar{fill:#C9D2DB}.v2f-fpv-rootbar{fill:#B8321F}
.v2f-fpv-head{fill:#fff;stroke:#B8321F;stroke-width:2}.v2f-fpv-head-l{font-size:11px;font-weight:700;fill:#B8321F}
.v2f-fpv-draw{stroke-dasharray:1;stroke-dashoffset:1;animation:v2f-fpv-draw .5s ease-out forwards;animation-delay:var(--d)}
.v2f-fpv-in{opacity:0;animation:v2f-fpv-in .4s ease-out forwards;animation-delay:var(--d)}
@keyframes v2f-fpv-draw{to{stroke-dashoffset:0}}
@keyframes v2f-fpv-in{from{opacity:0;translate:0 6px}to{opacity:1;translate:0 0}}
@media (prefers-reduced-motion:reduce){.v2f-fpv-draw{animation:none;stroke-dashoffset:0}.v2f-fpv-in{animation:none;opacity:1}}`;
  document.head.append(css);
}
{
  let q = 0; const queue = () => { if (!q) q = requestAnimationFrame(() => { q = 0; fishSync(); }); };
  onBodyToggle(queue);
  document.addEventListener('change', e => { if (e.target?.name === 'projectType' || e.target?.id === 'startExamples') queue(); }, true);
  document.addEventListener('af-fish-change', queue);
  queue();
}
// IS3: the top bar's 匯出 opens the fishbone editor's own 匯出與預覽 (the shell would open the block-diagram export)
document.addEventListener('click', e => {
  const b = e.target.closest?.('.af2-appbar .af2-actions button');
  if (!b || !fishActive() || b.getAttribute('aria-label') !== tr('匯出', 'Export')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const api = document.getElementById('af2-fish-frame')?.contentWindow?.afFishApi;
  if (api?.openExport) { FISH.pendingExport = false; try { api.openExport(); } catch (err) {} }
  else FISH.pendingExport = true;
}, true);
// LQ1: the shell's single-key architecture shortcuts (a/t/b/r/l/m/p/g/f) only skip sequence and flowchart, not
// fishbone; block them on the parent window while a fishbone design is active so L does not open the parts library
// and A does not add blocks to the hidden block-diagram model.
window.addEventListener('keydown', e => {
  if (!fishActive() || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  if (e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
  if (document.querySelector('dialog[open], .af2-scrim[data-state=open], .af2-start[data-state=open], .af2-ctx[data-state=open]')) return;
  if (/^[atbrlmpgf]$/i.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
window.afFishFrame = { sync: fishSync, active: fishActive, page: fishPage, load: fishPageAsync };
