/**
 * @patch GT5
 * @title 甘特檢視時匯出甘特圖：匯出與預覽（PNG／SVG）、複製圖片都輸出甘特圖（標題、任務名稱欄、月份與週、色條、依賴箭頭、里程碑），刻度依目前的週／日；時間軸檢視照舊
 * @layer engine
 */
/* GT5 (2026-12-09): with the Gantt view shown (GT2), what is exported is the Gantt chart. exportSvgDocument (L390, the
 * one export entry: 匯出與預覽, 複製圖片) asks window.afGanttSvg instead of afScheduleSvg when the schedule is in the Gantt
 * view; the export steps after it still run (scheduleStyleStep, L760, leaves a Gantt chart alone: it draws the amber
 * accents at the timeline cards). The schedule export dialog says which picture it makes (L706).
 * The picture: the design name and the date span with the number of tasks on top; then the same chart as on screen
 * (gtChart in 57: rows per lane, months and Mondays, bars coloured by status, arrows, conflicts, ◆) at the current week /
 * day scale, with a name column drawn in SVG. The scale covers the tasks (a few days either side), not today; today's
 * line is drawn only when it falls inside. Nothing is selected in the picture. Text styles are attributes, so the SVG
 * looks the same without the app's CSS. */
const GTX_FONT = 'Arial, Microsoft JhengHei, sans-serif';
// fit `s` into about `px` pixels (CJK about 13 px, other characters about 7.5 px at 13 px)
function gtxFit(s, px) {
  let w = 0, out = '';
  for (const ch of String(s)) { w += /[⺀-￿]/.test(ch) ? 13 : 7.5; if (w > px) return out + '…'; out += ch; }
  return out;
}
function afGanttSvg(transparent = false) {
  if (!model.nodes.length) throw Error(tr('請先新增任務，再預覽或匯出圖片。', 'Add a task first, then preview or export.'));
  const c = gtChart({ zoom: gtZoom(), fold: window.afGanttSettings?.()?.fold, collapsed: window.afGanttSettings?.()?.collapsed, fit: true }), M = 24, NW = 200, TOP = M + 54;
  const width = M + NW + c.W + M, height = TOP + c.HH + c.H + M;
  const spans = model.nodes.map(gtSpan).filter(Boolean);
  const fmt = n => { const t = new Date(n * 864e5); return t.getUTCFullYear() + '/' + String(t.getUTCMonth() + 1).padStart(2, '0') + '/' + String(t.getUTCDate()).padStart(2, '0'); };
  const sub = (spans.length ? fmt(Math.min(...spans.map(s => s[0]))) + ' → ' + fmt(Math.max(...spans.map(s => s[1]))) + ' · ' : '')
    + tr(model.nodes.length + ' 個任務', model.nodes.length + (model.nodes.length === 1 ? ' task' : ' tasks'))
    + (c.folds.some(f => !f.open) ? tr(' · 圖中有收折的空白期（⋯ 標記）', ' · empty periods are folded (⋯ marks)') : '');   // GT7
  const title = currentDesign()?.name || tr('專案時程', 'Project schedule');
  let names = `<text x="${M + 12}" y="${TOP + c.HH - 14}" font-size="12" font-weight="600" fill="#4F6175">${tr('任務', 'Task')}</text>`;
  for (const r of c.layout) {
    const y = TOP + c.HH + r.y;
    if (r.g) { names += `<rect x="${M}" y="${y}" width="${NW}" height="${c.GH}" fill="#EEF2F7"/><text x="${M + 12}" y="${y + 17}" font-size="12" font-weight="600" fill="#4F6175">${gtEsc(r.g.name)}${r.closed ? tr('（已收起）', ' (folded)') : ''}</text>`; continue; }
    if (r.sum) { names += `<line x1="${M}" x2="${M + NW}" y1="${y + c.RH}" y2="${y + c.RH}" stroke="#EEF1F5"/><text x="${M + 28}" y="${y + c.RH / 2 + 4.5}" font-size="13" font-style="italic" fill="#4F6175">${gtEsc(tr(r.sum.tasks.length + ' 個任務', r.sum.tasks.length + ' tasks'))}</text>`; continue; }   // GT8
    const st = GT_COL[r.n.afStatus] ? r.n.afStatus : 'none';
    names += `<line x1="${M}" x2="${M + NW}" y1="${y + c.RH}" y2="${y + c.RH}" stroke="#EEF1F5"/><circle cx="${M + 16}" cy="${y + c.RH / 2}" r="4" fill="${GT_COL[st]}"/>`
      + `<text x="${M + 28}" y="${y + c.RH / 2 + 4.5}" font-size="13" fill="#14202C">${gtEsc(gtxFit(r.n.title || tr('（未命名）', '(untitled)'), NW - 40))}</text>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${GTX_FONT}">`
    + `<defs>${c.defs}</defs>`
    + (transparent ? '' : `<rect x="0" y="0" width="${width}" height="${height}" fill="#fff"/>`)
    + `<text x="${M}" y="${M + 18}" font-size="18" font-weight="700" fill="#14202C">${gtEsc(title)}</text>`
    + `<text x="${M}" y="${M + 40}" font-size="12" fill="#607386">${gtEsc(sub)}</text>`
    + `<g class="v2f-gx-names">${names}</g>`
    + `<g class="v2f-gx-head" transform="translate(${M + NW},${TOP})">${c.head}</g>`
    + `<g class="v2f-gx-body" transform="translate(${M + NW},${TOP + c.HH})">${c.body}</g>`
    + `<line x1="${M}" x2="${M + NW + c.W}" y1="${TOP + c.HH}" y2="${TOP + c.HH}" stroke="#DCE3EC"/>`
    + `<line x1="${M + NW}" x2="${M + NW}" y1="${TOP}" y2="${TOP + c.HH + c.H}" stroke="#DCE3EC"/>`
    + `</svg>`;
  return { source: svg, width, height };
}
window.afGanttSvg = afGanttSvg;
