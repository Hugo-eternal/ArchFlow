/**
 * @patch GT5
 * @title 甘特檢視時匯出甘特圖：匯出與預覽（PNG／SVG）、複製圖片都輸出甘特圖（標題、任務名稱欄、月份與週、色條、依賴箭頭、里程碑），刻度依目前的日／週／月／季；色條左緣與列標是分支色，圖下有狀態與分支圖例（CR2）；時間軸檢視照舊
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
// SQ17 (user 2026-12-13): the pictures use the app's typeface (the diagram theme), as on screen and in the other exports; they
// named Arial / Microsoft JhengHei, so the embedded-font SVG carried 5.7 MB of a font no text used
const gtxFont = () => gtEsc(typeof fontStack === 'function' && typeof diagramTheme === 'function' ? fontStack(diagramTheme()) : 'sans-serif');
// fit `s` into about `px` pixels (CJK about 13 px, other characters about 7.5 px at 13 px)
function gtxFit(s, px) {
  let w = 0, out = '';
  for (const ch of String(s)) { w += /[⺀-￿]/.test(ch) ? 13 : 7.5; if (w > px) return out + '…'; out += ch; }
  return out;
}
// CR2: under the chart, what its colours and marks mean — only those that appear: the status colours of the bars,
// ◆ milestone / deadline, the red and amber outlines, then each branch with its colour. Items wrap to the width.
function gtxLegend(c, x0, x1) {
  const ST = { done: tr('已完成', 'Done'), doing: tr('進行中', 'In progress'), todo: tr('未開始', 'Not started'), none: tr('未設狀態', 'No status') };
  const items = ['done', 'doing', 'todo', 'none'].filter(k => c.used.status.has(k)).map(k => ({ t: ST[k], m: x => `<rect x="${x}" y="-5" width="16" height="10" rx="2" fill="${GT_COL[k]}" fill-opacity="${k === 'todo' || k === 'none' ? 0.32 : 1}"/>` }));
  if (c.used.mile) items.push({ t: tr('里程碑／期限', 'Milestone / deadline'), m: x => `<path d="M${x + 8} -6L${x + 14} 0L${x + 8} 6L${x + 2} 0Z" fill="${GT_COL.mile}"/>` });
  if (c.used.bad) items.push({ t: tr('日期衝突', 'Date conflict'), m: x => `<rect x="${x + 1}" y="-5" width="14" height="10" rx="2" fill="none" stroke="${GT_COL.bad}" stroke-width="2"/>` });
  if (c.used.late) items.push({ t: tr('逾期', 'Overdue'), m: x => `<rect x="${x + 1}" y="-5" width="14" height="10" rx="2" fill="none" stroke="${GT_COL.late}" stroke-width="2"/>` });
  // KD1: the key-date categories in use
  if (c.used.kd) for (const cat of [...new Map(kdShown().map(k => [kdCat(k).id, kdCat(k)])).values()]) items.push({ t: tr('關鍵日期 · ', 'Key date · ') + cat.name, m: x => `<path d="M${x + 8} -6L${x + 14} 0L${x + 8} 6L${x + 2} 0Z" fill="${gtEsc(cat.color)}"/>` });
  if (c.used.kd && kdShown().some(k => kdWas(k) !== null)) items.push({ t: tr('原日期（已延期）', 'Original date (moved)'), m: x => `<path d="M${x + 8} -6L${x + 14} 0L${x + 8} 6L${x + 2} 0Z" fill="#ffffff" stroke="#4F6175" stroke-width="1.5"/>` });   // KD5
  for (const r of c.layout) if (r.g?.color) items.push({ t: r.g.name, m: x => `<rect x="${x}" y="-5" width="16" height="10" rx="2" fill="#E3E8EF"/><rect x="${x}" y="-5" width="4" height="10" rx="1" fill="${gtEsc(r.g.color)}"/>` });
  if (!items.length) return { svg: '', h: 0 };
  let x = x0, y = 22, svg = '';
  for (const it of items) {
    const t = gtxFit(it.t, 220), w = 22 + [...t].reduce((a, ch) => a + (/[⺀-￿]/.test(ch) ? 12 : 7), 0) + 18;
    if (x > x0 && x + w > x1) { x = x0; y += 20; }
    svg += `<g transform="translate(0,${y})">${it.m(x)}<text x="${x + 22}" y="4" font-size="12" fill="#33414F">${gtEsc(t)}</text></g>`;
    x += w;
  }
  return { svg, h: y + 10 };
}
function afGanttSvg(transparent = false) {
  if (!model.nodes.length) throw Error(tr('請先新增任務，再預覽或匯出圖片。', 'Add a task first, then preview or export.'));
  // SQ15: a long plan at a fine scale was tens of thousands of pixels wide (10 years at 週: 33,296 px; PNG failed); the
  // picture takes the next coarser scale until it is at most 30000 px wide, and its subtitle says which scale it used
  const st = window.afGanttSettings?.(), zooms = ['day', 'week', 'month', 'quarter'], chart = z => gtChart({ zoom: z, fold: st?.fold, collapsed: st?.collapsed, fit: true });
  let zoom = gtZoom(), c = chart(zoom);
  for (let i = zooms.indexOf(zoom) + 1; c.W > 30000 && i < zooms.length; i++) { zoom = zooms[i]; c = chart(zoom); }
  const coarser = zoom !== gtZoom(), M = 24, NW = 200, TOP = M + 54;
  const legend = gtxLegend(c, M, M + NW + c.W), width = M + NW + c.W + M, height = TOP + c.HH + c.H + legend.h + M;
  const spans = model.nodes.map(gtSpan).filter(Boolean);
  const fmt = n => { const t = new Date(n * 864e5); return t.getUTCFullYear() + '/' + String(t.getUTCMonth() + 1).padStart(2, '0') + '/' + String(t.getUTCDate()).padStart(2, '0'); };
  const sub = (spans.length ? fmt(Math.min(...spans.map(s => s[0]))) + ' → ' + fmt(Math.max(...spans.map(s => s[1]))) + ' · ' : '')
    + tr(model.nodes.length + ' 個任務', model.nodes.length + (model.nodes.length === 1 ? ' task' : ' tasks'))
    + (c.folds.some(f => !f.open) ? tr(' · 圖中有收折的空白期（⋯ 標記）', ' · empty periods are folded (⋯ marks)') : '')   // GT7
    + (coarser ? tr(' · 圖太寬，改用「' + { month: '月', quarter: '季', week: '週' }[zoom] + '」刻度', ' · too wide, drawn by ' + zoom) : '')
    + kdHiddenNote();   // SQ7
  const title = currentDesign()?.name || tr('專案時程', 'Project schedule');
  const laneCol = new Map(c.layout.filter(r => r.g).map(r => [r.g.lane, r.g.color]));
  let names = `<text x="${M + 12}" y="${TOP + c.HH - 14}" font-size="12" font-weight="600" fill="#4F6175">${tr('任務', 'Task')}</text>`;
  for (const r of c.layout) {
    const y = TOP + c.HH + r.y;
    if (r.kd) { names += `<rect x="${M}" y="${y}" width="${NW}" height="${r.h}" fill="#F7F4EE"/><text x="${M + 12}" y="${y + 19}" font-size="12" font-weight="600" fill="#4F6175">${tr('關鍵日期', 'Key dates')}</text>`; continue; }   // KD1
    if (r.g) {
      const sw = r.g.color ? `<rect x="${M + 12}" y="${y + 8}" width="10" height="10" rx="2" fill="${gtEsc(r.g.color)}"/>` : '', tx = M + (r.g.color ? 28 : 12);
      names += `<rect x="${M}" y="${y}" width="${NW}" height="${c.GH}" fill="#EEF2F7"/>${sw}<text x="${tx}" y="${y + 17}" font-size="12" font-weight="600" fill="#4F6175">${gtEsc(gtxFit(r.g.name, NW - (tx - M) - 8 - (r.closed ? 72 : 0)) + (r.closed ? tr('（已收起）', ' (folded)') : ''))}</text>`;   // the name is shortened, never 已收起
      continue;
    }
    const lc = r.sum ? r.sum.color : laneCol.get(r.n.graphLane || 0);
    if (lc) names += `<rect x="${M}" y="${y}" width="3" height="${c.RH}" fill="${gtEsc(lc)}"/>`;
    if (r.sum) { names += `<line x1="${M}" x2="${M + NW}" y1="${y + c.RH}" y2="${y + c.RH}" stroke="#EEF1F5"/><text x="${M + 28}" y="${y + c.RH / 2 + 4.5}" font-size="13" font-style="italic" fill="#4F6175">${gtEsc(tr(r.sum.tasks.length + ' 個任務', r.sum.tasks.length + ' tasks'))}</text>`; continue; }   // GT8
    const st = GT_COL[r.n.afStatus] ? r.n.afStatus : 'none';
    names += `<line x1="${M}" x2="${M + NW}" y1="${y + c.RH}" y2="${y + c.RH}" stroke="#EEF1F5"/><circle cx="${M + 16}" cy="${y + c.RH / 2}" r="4" fill="${GT_COL[st]}"/>`
      + `<text x="${M + 28}" y="${y + c.RH / 2 + 4.5}" font-size="13" fill="#14202C">${gtEsc(gtxFit(r.n.title || tr('未命名任務', 'Untitled task'), NW - 40))}</text>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${gtxFont()}">`
    + `<defs>${c.defs}</defs>`
    + (transparent ? '' : `<rect x="0" y="0" width="${width}" height="${height}" fill="#fff"/>`)
    + `<text x="${M}" y="${M + 18}" font-size="18" font-weight="700" fill="#14202C">${gtEsc(title)}</text>`
    + `<text x="${M}" y="${M + 40}" font-size="12" fill="#607386">${gtEsc(sub)}</text>`
    + `<g class="v2f-gx-names">${names}</g>`
    + `<g class="v2f-gx-head" transform="translate(${M + NW},${TOP})">${c.head}</g>`
    + `<g class="v2f-gx-body" transform="translate(${M + NW},${TOP + c.HH})">${c.body}</g>`
    + `<line x1="${M}" x2="${M + NW + c.W}" y1="${TOP + c.HH}" y2="${TOP + c.HH}" stroke="#DCE3EC"/>`
    + `<line x1="${M + NW}" x2="${M + NW}" y1="${TOP}" y2="${TOP + c.HH + c.H}" stroke="#DCE3EC"/>`
    + `<g class="v2f-gx-legend" transform="translate(0,${TOP + c.HH + c.H})">${legend.svg}</g>`
    + `</svg>`;
  return { source: svg, width, height };
}
window.afGanttSvg = afGanttSvg;
