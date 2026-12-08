/**
 * @patch UX9
 * @title 匯出介面一致：架構圖匯出改為「左邊選項、右邊即時預覽」（與專案時程、上電時序相同）；各設計的匯出用同樣的名稱（匯出格式、輸出版面、1×／2×、JSON 專案（所有設計））；流程圖選單的 JSON 註明只含這張流程圖
 * @layer shell
 * @anchor editor .layout
 */
/* UX9 (critique 2026-12-08 E1): four design types had four export UIs. Architecture: a narrow form with the preview in
 * a second modal; schedule: options + live preview; power sequence: destination presets + live preview; flowchart: a
 * four-item menu. Their words differed too (檔案格式 / 匯出格式, 輸出版面 / 畫面尺寸, 1× / 1 倍, JSON 專案（所有設計） /
 * JSON 可編輯專案), and the flowchart's JSON (one flowchart) did not say it was not the project.
 * Now the architecture dialog has the same two-pane layout as the schedule: options on the left, a live preview on the
 * right that follows every option (format, layout, resolution, transparency, legend, slide frame, the adjust buttons);
 * 「放大預覽」 still opens the large preview. The engine's labels are aligned (L251 匯出與預覽 / 匯出格式, L700
 * 輸出版面 / 1× 2× 3× / JSON 專案（所有設計）), and the flowchart menu's JSON entry reads 「只含這張流程圖、不含圖片；
 * 整個專案請用「儲存」」. Below 900 px the dialog stays one column without the pane. The power sequence keeps its
 * destination presets (its own editor). */
function exportPane() {
  const dlg = document.getElementById('exportDialog'); if (!dlg || dlg.querySelector('.v2f-xp-pane')) return;
  const pane = document.createElement('section'); pane.className = 'v2f-xp-pane';
  pane.innerHTML = '<div class="v2f-xp-head"><strong></strong><span class="v2f-xp-size"></span></div><div class="v2f-xp-stage"><img alt=""></div>';
  dlg.classList.add('v2f-xp'); dlg.querySelector('.dialog-body')?.after(pane);
}
let exportPaneUrl = null, exportPaneQ = 0;
function exportPaneUpdate() {
  const dlg = document.getElementById('exportDialog'), pane = dlg?.querySelector('.v2f-xp-pane'); if (!pane || !dlg.open) return;
  pane.querySelector('.v2f-xp-head strong').textContent = tr('匯出預覽', 'Export preview');
  const json = document.getElementById('exportFormat')?.value === 'json';
  pane.classList.toggle('is-json', json);
  const img = pane.querySelector('img'), size = pane.querySelector('.v2f-xp-size');
  if (json || typeof pageExportDocument !== 'function' || !model.nodes.length) { img.removeAttribute('src'); size.textContent = json ? tr('JSON 沒有圖片預覽', 'No picture for JSON') : ''; return; }
  try {
    const r = pageExportDocument(!!document.getElementById('transparentExport')?.checked);
    if (exportPaneUrl) URL.revokeObjectURL(exportPaneUrl);
    exportPaneUrl = URL.createObjectURL(new Blob([r.source], { type: 'image/svg+xml;charset=utf-8' }));
    img.src = exportPaneUrl; img.alt = tr('匯出預覽', 'Export preview');
    const sc = document.getElementById('exportFormat')?.value === 'png' ? Number(document.getElementById('exportScale')?.value || 1) : 1;
    size.textContent = r.width ? `${Math.round(r.width * sc)} × ${Math.round(r.height * sc)} px` : '';
  } catch (e) { size.textContent = ''; }
}
const queueExportPane = () => { clearTimeout(exportPaneQ); exportPaneQ = setTimeout(exportPaneUpdate, 120); };
{
  const css = document.createElement('style');
  css.textContent = '@media (min-width:900px){' +
    '#exportDialog.v2f-xp{width:min(1080px,94vw)!important}' +
    '#exportDialog.v2f-xp[open]{display:grid!important;grid-template-columns:400px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;max-height:min(860px,92vh)}' +
    '#exportDialog.v2f-xp>.dialog-head,#exportDialog.v2f-xp>.export-foot{grid-column:1/-1}' +
    '#exportDialog.v2f-xp>.dialog-body{grid-column:1;grid-row:2;min-height:0;overflow:auto}' +
    '#exportDialog.v2f-xp>.v2f-xp-pane{grid-column:2;grid-row:2;display:flex;flex-direction:column;min-height:0;border-left:1px solid #E1E7EE;background:#F3F5F8}' +
    '}' +
    '@media (max-width:899.98px){#exportDialog .v2f-xp-pane{display:none}}' +
    '.v2f-xp-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #E1E7EE;background:#fff;font-size:13px}' +
    '.v2f-xp-head strong{font-weight:600;color:#14202C}.v2f-xp-size{color:#5B6B7C;font-variant-numeric:tabular-nums}' +
    '.v2f-xp-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;' +
    'background-color:#EEF2F6;background-image:linear-gradient(45deg,#E3E8EE 25%,transparent 25%),linear-gradient(-45deg,#E3E8EE 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#E3E8EE 75%),linear-gradient(-45deg,transparent 75%,#E3E8EE 75%);background-size:16px 16px;background-position:0 0,0 8px,8px -8px,-8px 0}' +
    '.v2f-xp-stage img{max-width:100%;max-height:100%;box-shadow:0 1px 4px rgba(20,32,44,.14)}.v2f-xp-pane.is-json .v2f-xp-stage img{display:none}';
  document.head.append(css);
}
// follow the dialog: opening, any option, and the readability box (redrawn after the adjust buttons and option changes)
{
  const dlg = document.getElementById('exportDialog');
  if (dlg) {
    exportPane();
    new MutationObserver(() => { if (dlg.open) queueExportPane(); }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
    dlg.addEventListener('change', queueExportPane, true);
    dlg.addEventListener('input', queueExportPane, true);
    const rb = document.getElementById('readability');
    if (rb) new MutationObserver(queueExportPane).observe(rb, { childList: true });
    dlg.addEventListener('close', () => { if (exportPaneUrl) { URL.revokeObjectURL(exportPaneUrl); exportPaneUrl = null; } dlg.querySelector('.v2f-xp-pane img')?.removeAttribute('src'); });
  }
}
// flowchart export menu: the JSON entry is this flowchart only
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-flow-frame', 'UX9 flowchart JSON entry', U('r("可再開啟編輯（Ctrl+S）；不含圖片","Reopen to edit (Ctrl+S); no pictures")'),
    U('r("只含這張流程圖、不含圖片；整個專案請用「儲存」","This flowchart only, no pictures; use Save for the whole project")'));
}
window.afExportPane = { update: exportPaneUpdate, src: () => document.querySelector('#exportDialog .v2f-xp-pane img')?.getAttribute('src') || '', size: () => document.querySelector('#exportDialog .v2f-xp-size')?.textContent || '' };
