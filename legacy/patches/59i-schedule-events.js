/**
 * @patch KD4
 * @title 事件總表（KD11 起）：左側每列一個案子（或類別），上方是時間；「時間刻度｜月份格｜清單」三種畫法，一次看 3／6／12 個月、範圍外在列尾提示；日期粗體、名稱最多 5 個字、太近的錯開三層再合併「+N」；匯出圖片照目前範圍與畫法、CSV；沒有事件時可「載入車用範例」（KD12）
 * @layer shell
 * @anchor editor #view
 * @anchor schedule .af2-cmdbar [data-cmd="add"]
 * @anchor schedule .af2-cmdbar [data-cmd="auto"]
 * @anchor schedule .af2-cmdbar [data-cmd="branch"]
 */
/* KD4 (使用者 2026-12-10) gave the schedule a third view, 事件 (the view segment, 57; kept in the design like 甘特: engine
 * L547 / L555 / L559, 56). KD11 (使用者 2026-12-10: 事件可能是左側是各案子，上方是時間軸; 按照 demo 修改; demo
 * docs/demo/schedule-events-portfolio.html) makes it a board of separate dates, apart from the tasks: one row per
 * project (案子, KD10; 未分案 last) or per category, the months across the top, and each key date pinned on its day with
 * the date in bold and at most five characters of its name. What matters is when each thing happens, so:
 * - 時間刻度: the days to scale inside a window of 3, 6 or 12 months that keeps the chart's width (‹ › move it by a
 *   month, 今天 brings today back); dates outside are named at the ends of their row (「← 10/05 Kickoff」「→ 09/15 量產出貨
 *   +1」, pressing one moves the window there). In a row, a pin takes the first of three levels its date and name clear,
 *   then the first its date alone clears; failing that it joins the nearest group (+N) as a small mark at the row's foot.
 * - 月份格: a cell per row and month, its key dates listed by day: the least about gaps, the most about dates.
 * - 清單: the rows of the table, edited in place (KD8), with the project.
 * Done is faded, past and not done is red, within 14 days is underlined; a moved date keeps its old day (KD5). Today is
 * a dashed line. The export dialog makes the picture of the window and the way shown (engine L390 asks
 * window.afEventsSvg); 匯出 CSV writes every key date. Editing on the chart is 59l; projects 59n; categories 59k. */
const EV = { mode: 'scale', rows: 'proj', start: null, span: 6, q: 0, focus: null, geo: null };
const EV_C = { ink: '#14202C', muted: '#4F6175', hint: '#607386', rule: '#DCE3EC', red: '#B4362B', blue: '#2B5C8A', today: '#33414F', now: '#F1F5FA' };
const evActive = () => typeof isSchedule === 'function' && isSchedule() && window.afScheduleView?.() === 'events' && !document.querySelector('#startScreen:not([hidden])');
const evMonthAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number), t = new Date(Date.UTC(y, m - 1 + n, 1)); return t.toISOString().slice(0, 7); };
const evDay1 = ym => gtDay(ym + '-01');
const evStart = () => EV.start || (EV.start = evMonthAdd(kdIso(gtToday()).slice(0, 7), -1));
const evRange = () => { const s = evStart(); return { a: evDay1(s), b: evDay1(evMonthAdd(s, EV.span)) }; };   // b: the first day after
const evMd = iso => iso.slice(5).replace('-', '/');
const evWd = iso => { const i = new Date(gtDay(iso) * 864e5).getUTCDay(); return tr('週' + '日一二三四五六'[i], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]); };
const evMeasure = (() => { let ctx = null; return (s, w = 500) => { try { ctx = ctx || document.createElement('canvas').getContext('2d'); ctx.font = w + ' 13px ' + kdFontStack(); return ctx.measureText(s).width; } catch (e) { return s.length * 13; } }; })();
const evName = k => kdShortName(k.title || tr('（未命名）', '(untitled)'));
const evKind = k => { const d = gtDay(k.date), t = gtToday(); return k.status === 'done' ? 'done' : d < t ? 'late' : d - t <= 14 ? 'soon' : ''; };
const evMonthName = (ym, first) => { const m = Number(ym.slice(5)), t = new Date(evDay1(ym) * 864e5); return first ? tr(ym.slice(0, 4) + ' 年 ' + m + ' 月', t.toLocaleString('en', { month: 'short', year: 'numeric', timeZone: 'UTC' })) : tr(m + ' 月', t.toLocaleString('en', { month: 'short', timeZone: 'UTC' })); };
// the rows: projects in their order and 未分案, or the categories shown
function evRowsOf() {
  const ks = kdShown();
  if (EV.rows === 'cat') return kdCats().filter(c => !KD_HIDDEN.has(c.id)).map(c => ({ key: c.id, name: c.name, sub: '', color: c.color, ks: ks.filter(k => kdCat(k).id === c.id) }));
  const rows = kdProjs().map(p => ({ key: p.id, name: p.name, sub: p.sub, ks: ks.filter(k => k.proj === p.id) })), none = ks.filter(k => !kdProj(k));
  if (none.length || !rows.length) rows.push({ key: '', name: tr('未分案', 'No project'), sub: '', ks: none });
  return rows;
}
const evTip = k => k.date.replace(/-/g, '/') + ' ' + evWd(k.date) + ' · ' + (k.title || '') + ' · ' + kdCat(k).name + (kdProj(k) ? ' · ' + kdProj(k).name : '') + (kdWas(k) !== null ? tr('（原 ' + evMd(k.was) + '）', ' (was ' + evMd(k.was) + ')') : '');
// 時間刻度: one SVG for the screen (edit: bands to double-click and drop on, 59l) and for the picture
function evScale(W, edit = false) {
  const rows = evRowsOf();
  if (!rows.length) return null;
  const { a, b } = evRange(), LW = W < 900 ? 160 : 210, R = 18, HH = 58, X = d => LW + (d - a) / (b - a) * (W - LW - R), today = gtToday();
  let y = HH, body = '';
  const geoRows = [];
  for (const r of rows) {
    const inR = r.ks.filter(k => { const d = gtDay(k.date); return d >= a && d < b; }).sort((p, q) => p.date.localeCompare(q.date));
    const before = r.ks.filter(k => gtDay(k.date) < a).sort((p, q) => q.date.localeCompare(p.date)), after = r.ks.filter(k => gtDay(k.date) >= b).sort((p, q) => p.date.localeCompare(q.date));
    // three levels: full label, then the date alone, then the nearest group (+N) as a mark at the foot of the row
    const LV = [0, 1, 2], ends = LV.map(() => -1e9), last = LV.map(() => null), items = [];
    for (const k of inR) {
      const x = X(gtDay(k.date)), dw = evMeasure(evMd(k.date), 700), full = 14 + dw + 5 + evMeasure(evName(k)) + 6, left = x + full > W - R;
      const span = w => left ? [x - w, x + 8] : [x - 8, x + w];
      let lv = LV.find(l => ends[l] + 6 <= span(full)[0]), lab = 'full';
      if (lv === undefined) { lv = LV.find(l => ends[l] + 6 <= span(14 + dw + 4)[0]); lab = 'date'; }
      if (lv === undefined) { const g = last.filter(Boolean).sort((p, q) => q.x - p.x)[0]; g.more.push(k); items.push({ k, x, merged: true }); continue; }
      const it = { k, x, lv, lab, left, more: [] }; items.push(it); last[lv] = it; ends[lv] = span(lab === 'full' ? full : 14 + dw + 4)[1];
    }
    const used = Math.max(0, ...items.filter(i => !i.merged).map(i => i.lv)), hint = before.length || after.length, H = 26 + (used + 1) * 22 + (hint ? 12 : 0), cy = l => y + 24 + l * 22;
    geoRows.push({ key: r.key, y, h: H });
    if (edit) body += `<rect class="v2f-ev-row" data-row="${gtEsc(r.key)}" x="${LW}" y="${y}" width="${W - R - LW}" height="${H}" fill="transparent"/>`;
    body += `<line x1="0" x2="${W}" y1="${y + H}" y2="${y + H}" stroke="${EV_C.rule}"/>`;
    body += r.color ? `<path d="M19 ${y + H / 2 - 6}l6 6l-6 6l-6 -6z" fill="${gtEsc(r.color)}"/><text x="32" y="${y + H / 2 + 5}" font-size="14" font-weight="700" fill="${EV_C.ink}">${gtEsc(gtxFit(r.name, LW - 44))}</text>`
      : `<text x="14" y="${y + H / 2 - (r.sub ? 2 : -5)}" font-size="14" font-weight="700" fill="${r.key ? EV_C.ink : EV_C.muted}">${gtEsc(gtxFit(r.name, LW - 24))}</text>${r.sub ? `<text x="14" y="${y + H / 2 + 15}" font-size="12" fill="${EV_C.hint}">${gtEsc(gtxFit(r.sub, LW - 24))}</text>` : ''}`;
    if (edit && !r.ks.length) body += `<text class="v2f-ev-hint" x="${LW + 12}" y="${y + H / 2 + 4}" font-size="12" fill="${EV_C.hint}">${tr('雙擊這一列，在該日新增事件', 'Double-click this row to add a date')}</text>`;
    if (before.length) body += `<g class="v2f-ev-jump" data-kd="${gtEsc(before[0].id)}"><title>${gtEsc(before.map(evTip).join('\n'))}</title><text x="${LW + 6}" y="${y + H - 5}" font-size="12" font-weight="600" fill="${EV_C.blue}">${gtEsc('← ' + evMd(before[0].date) + ' ' + evName(before[0]) + (before.length > 1 ? ' +' + (before.length - 1) : ''))}</text></g>`;
    if (after.length) body += `<g class="v2f-ev-jump" data-kd="${gtEsc(after[0].id)}"><title>${gtEsc(after.map(evTip).join('\n'))}</title><text x="${W - R}" y="${y + H - 5}" text-anchor="end" font-size="12" font-weight="600" fill="${EV_C.blue}">${gtEsc('→ ' + evMd(after[0].date) + ' ' + evName(after[0]) + (after.length > 1 ? ' +' + (after.length - 1) : ''))}</text></g>`;
    let under = '', backs = '', pins = '', labs = '';
    for (const it of items) {
      const k = it.k, c = gtEsc(kdCat(k).color), kind = evKind(k), op = kind === 'done' ? ' opacity="0.7"' : '', tip = `<title>${gtEsc(evTip(k))}</title>`;
      if (it.merged) { pins += `<g class="v2f-ev-kd" data-kd="${gtEsc(k.id)}"${op}>${tip}<path d="M${it.x} ${y + H - 14}l4 4l-4 4l-4 -4z" fill="${c}"/></g>`; continue; }
      const py = cy(it.lv), w = kdWas(k);
      if (w !== null && w >= a) under += `<g${op}>${kdMoveSvg(X(w), it.x, py, c)}</g>`;   // KD5
      pins += `<g class="v2f-ev-kd" data-kd="${gtEsc(k.id)}"${op}>${tip}<path d="M${it.x} ${py - 7}l7 7l-7 7l-7 -7z" fill="${kind === 'done' ? '#ffffff' : c}" stroke="${kind === 'late' ? EV_C.red : c}" stroke-width="1.5"/></g>`;
      // SQ34: a white band behind the label, so the month lines and the today line pass under it
      const tw = (it.lab === 'full' ? evMeasure(evMd(k.date), 700) + 4 + evMeasure(evName(k)) : evMeasure(evMd(k.date), 700)) + (it.more.length ? evMeasure(' +' + it.more.length, 700) : 0);
      backs += `<rect x="${(it.left ? it.x - 11 - tw : it.x + 11) - 2}" y="${py - 8}" width="${tw + 4}" height="17" fill="#ffffff"/>`;
      const date = `<tspan font-weight="700" fill="${kind === 'late' ? EV_C.red : EV_C.ink}"${kind === 'soon' ? ' text-decoration="underline"' : ''}>${evMd(k.date)}</tspan>`, more = it.more.length ? `<tspan fill="${EV_C.blue}" font-weight="700"> +${it.more.length}</tspan>` : '';
      labs += `<g class="v2f-ev-kd" data-kd="${gtEsc(k.id)}"${op}>${it.more.length ? `<title>${gtEsc([k, ...it.more].map(evTip).join('\n'))}</title>` : tip}<text x="${it.left ? it.x - 11 : it.x + 11}" y="${py + 4.5}"${it.left ? ' text-anchor="end"' : ''} font-size="13" fill="${EV_C.ink}" stroke="#ffffff" stroke-width="4" paint-order="stroke">${date}${it.lab === 'full' ? ' ' + gtEsc(evName(k)) : ''}${more}</text></g>`;
    }
    body += under + backs + pins + labs;
    y += H;
  }
  // the months across the top and their lines; today
  let head = '';
  for (let i = 0, ym = evStart(); i < EV.span; i++, ym = evMonthAdd(ym, 1)) {
    const d0 = evDay1(ym), d1 = evDay1(evMonthAdd(ym, 1)), x = X(d0), first = i === 0 || ym.endsWith('-01');
    if (today >= d0 && today < d1) head += `<rect x="${x}" y="0" width="${X(d1) - x}" height="${HH}" fill="${EV_C.now}"/>`;
    head += `<line x1="${x}" x2="${x}" y1="${HH - 18}" y2="${y}" stroke="${EV_C.rule}"/>${first ? `<text x="${x + 6}" y="${HH - 26}" font-size="12" font-weight="700" fill="${EV_C.muted}">${ym.slice(0, 4)}</text>` : ''}<text x="${x + 6}" y="${HH - 8}" font-size="13" font-weight="700" fill="${EV_C.ink}">${gtEsc(evMonthName(ym, false))}</text>`;
  }
  const tx = today >= a && today < b ? X(today) : null;
  // SQ34: the today line goes under the rows (their labels hide it), its label stays on top
  const tline = tx === null ? '' : `<line x1="${tx}" x2="${tx}" y1="4" y2="${y}" stroke="${EV_C.today}" stroke-dasharray="3 3"/>`;
  const tl = tx === null ? '' : `<text x="${tx + 4}" y="14" font-size="12" font-weight="700" fill="${EV_C.today}" stroke="#ffffff" stroke-width="4" paint-order="stroke">${tr('今天', 'Today')} ${gtMD(today)}</text>`;
  const svg = head + `<line x1="0" x2="${W}" y1="${HH}" y2="${HH}" stroke="${EV_C.rule}"/><line x1="${LW}" x2="${LW}" y1="0" y2="${y}" stroke="${EV_C.rule}"/>` + tline + body + tl;
  return { svg, W, H: y + 1, geo: { a, b, LW, R, HH, W, X, inv: x => a + (x - LW) / (W - LW - R) * (b - a), rows: geoRows } };
}
// 月份格: the screen (HTML) and the picture (SVG) list the same cells
function evGridData() {
  const months = [...Array(EV.span)].map((_, i) => evMonthAdd(evStart(), i)), rows = evRowsOf();
  return { months, rows: rows.map(r => ({ ...r, cells: months.map(m => r.ks.filter(k => k.date.startsWith(m)).sort((p, q) => p.date.localeCompare(q.date))) })) };
}
function evGridHtml() {
  const { months, rows } = evGridData(), cur = kdIso(gtToday()).slice(0, 7), { a, b } = evRange();
  const chip = k => `<button type="button" class="v2f-ev-chip v2f-ev-kd ${evKind(k)}" data-kd="${gtEsc(k.id)}" title="${gtEsc(evTip(k))}"><i style="background:${gtEsc(kdCat(k).color)}"></i><b>${Number(k.date.slice(8))}</b><span>${gtEsc(evName(k))}</span></button>`;
  let h = `<div class="v2f-ev-grid" style="grid-template-columns:minmax(150px,210px) repeat(${months.length},minmax(${EV.span > 6 ? 92 : 120}px,1fr))"><div class="h rn">${EV.rows === 'cat' ? tr('類別', 'Category') : tr('案子', 'Project')}</div>`
    + months.map((m, i) => `<div class="h${m === cur ? ' now' : ''}">${gtEsc(evMonthName(m, i === 0 || m.endsWith('-01')))}</div>`).join('');
  for (const r of rows) {
    h += `<div class="rn">${r.color ? `<strong><i style="background:${gtEsc(r.color)}"></i>${gtEsc(r.name)}</strong>` : `<strong${r.key ? '' : ' class="none"'}>${gtEsc(r.name)}</strong>${r.sub ? `<span>${gtEsc(r.sub)}</span>` : ''}`}</div>`;
    h += r.cells.map((ks, i) => `<div class="c v2f-ev-cell${months[i] === cur ? ' now' : ''}" data-row="${gtEsc(r.key)}" data-month="${months[i]}">${ks.map(chip).join('')}</div>`).join('');
  }
  const out = kdShown().filter(k => { const d = gtDay(k.date); return d < a || d >= b; }).length;
  return h + '</div>' + (out ? `<p class="v2f-ev-out">${tr('範圍外還有 ' + out + ' 個事件，用 ‹ › 移動範圍。', out + ' more outside this window: move it with ‹ ›.')}</p>` : '');
}
function evGridSvg(W) {
  const { months, rows } = evGridData();
  if (!rows.length) return null;
  const LW = 210, HH = 34, cw = (W - LW) / months.length, cur = kdIso(gtToday()).slice(0, 7);
  let s = '', y = HH;
  months.forEach((m, i) => { const x = LW + i * cw; s += (m === cur ? `<rect x="${x}" y="0" width="${cw}" height="${HH}" fill="${EV_C.now}"/>` : '') + `<text x="${x + 8}" y="22" font-size="13" font-weight="700" fill="${EV_C.ink}">${gtEsc(evMonthName(m, i === 0 || m.endsWith('-01')))}</text>`; });
  let lines = '';   // SQ34: the month lines go under the names that run into the next month
  for (const r of rows) {
    const H = Math.max(44, 14 + Math.max(1, ...r.cells.map(c => c.length)) * 22);
    s += r.color ? `<path d="M19 ${y + 15}l6 6l-6 6l-6 -6z" fill="${gtEsc(r.color)}"/><text x="32" y="${y + 26}" font-size="14" font-weight="700" fill="${EV_C.ink}">${gtEsc(gtxFit(r.name, LW - 44))}</text>`
      : `<text x="14" y="${y + 24}" font-size="14" font-weight="700" fill="${r.key ? EV_C.ink : EV_C.muted}">${gtEsc(gtxFit(r.name, LW - 24))}</text>${r.sub ? `<text x="14" y="${y + 41}" font-size="12" fill="${EV_C.hint}">${gtEsc(gtxFit(r.sub, LW - 24))}</text>` : ''}`;
    r.cells.forEach((ks, i) => {
      const x = LW + i * cw;
      ks.forEach((k, j) => {
        const cy = y + 20 + j * 22, kind = evKind(k), op = kind === 'done' ? ' opacity="0.7"' : '';
        s += `<g${op}><path d="M${x + 13} ${cy - 5}l5 5l-5 5l-5 -5z" fill="${gtEsc(kdCat(k).color)}"/><text x="${x + 24}" y="${cy + 4.5}" font-size="13" fill="${EV_C.ink}"><tspan font-weight="700" fill="${kind === 'late' ? EV_C.red : EV_C.ink}">${Number(k.date.slice(8))}</tspan> ${gtEsc(evName(k))}</text></g>`;
      });
    });
    y += H;
    s += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${EV_C.rule}"/>`;
  }
  months.forEach((m, i) => { lines += `<line x1="${LW + i * cw}" x2="${LW + i * cw}" y1="0" y2="${y}" stroke="${EV_C.rule}"/>`; });
  return { svg: `<line x1="0" x2="${W}" y1="${HH}" y2="${HH}" stroke="${EV_C.rule}"/>` + lines + s, W, H: y + 1 };
}
// the table of every key date (CSV): date, name, project, category, status, from today (SQ7: hidden categories too)
const evRows = () => kdList().slice().sort((a, b) => a.date.localeCompare(b.date)).map(k => {
  const d = gtDay(k.date) - gtToday();
  return [k.date.replace(/-/g, '/'), k.title || '', kdProj(k)?.name || '', kdCat(k).name, k.status === 'done' ? tr('已完成', 'Done') : k.status === 'moved' ? tr('已延期', 'Moved') + (kdWas(k) !== null ? tr('（原 ' + k.was.replace(/-/g, '/') + '）', ' (was ' + k.was.replace(/-/g, '/') + ')') : '') : tr('未到', 'Upcoming'), k.status === 'done' ? '' : d === 0 ? tr('今天', 'today') : d > 0 ? tr('剩 ' + d + ' 天', d + ' days left') : tr('已過 ' + -d + ' 天', -d + ' days ago'), k.id, d < 0 && k.status !== 'done'];
});
const evHead = () => [tr('日期', 'Date'), tr('名稱', 'Name'), tr('案子', 'Project'), tr('類別', 'Category'), tr('狀態', 'Status'), tr('距今', 'From today')];
function evCsv() {
  const q = v => /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  return '﻿' + [evHead(), ...evRows().map(r => r.slice(0, 6))].map(r => r.map(v => q(String(v))).join(',')).join('\r\n') + '\r\n';
}
const evFile = () => ([projectMeta?.name, currentDesign()?.name].filter(Boolean).join(' - ') || tr('事件時程', 'Event schedule')).replace(/[\\/:*?"<>|]/g, '_').slice(0, 100);
// KD8: the list is where many dates are typed in: every row is its fields, 「＋ 新增一列」 adds the next one
function evListHtml() {
  const ks = kdShown().slice().sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)), today = gtToday(), cats = kdCats(), ps = kdProjs();
  const st = [['todo', tr('未到', 'Upcoming')], ['moved', tr('已延期', 'Moved')], ['done', tr('已完成', 'Done')]];
  const row = k => {
    const d = gtDay(k.date) - today, late = d < 0 && k.status !== 'done', left = k.status === 'done' ? '' : d === 0 ? tr('今天', 'today') : d > 0 ? tr('剩 ' + d + ' 天', d + ' days left') : tr('已過 ' + -d + ' 天', -d + ' days ago');
    const nm = k.title || tr('（未命名）', '(untitled)'), pj = kdProj(k) ? k.proj : '';
    return `<tr data-kd="${gtEsc(k.id)}" class="${k.id === KDE.sel ? 'sel' : ''}${late ? ' late' : ''}">`
      + `<td><input type="date" name="evDate" value="${k.date}" aria-label="${gtEsc(tr('「' + nm + '」的日期', 'Date of "' + nm + '"'))}"></td>`
      + `<td><input name="evTitle" maxlength="60" value="${gtEsc(k.title)}" placeholder="${tr('名稱', 'Name')}" aria-label="${tr('名稱', 'Name')}"></td>`
      + `<td><select name="evProj" aria-label="${gtEsc(tr('「' + nm + '」的案子', 'Project of "' + nm + '"'))}"><option value=""${pj ? '' : ' selected'}>${tr('未分案', 'No project')}</option>${ps.map(p => `<option value="${gtEsc(p.id)}"${pj === p.id ? ' selected' : ''}>${gtEsc(p.name)}</option>`).join('')}</select></td>`
      + `<td><span class="v2f-ev-sw" style="background:${gtEsc(kdCat(k).color)}"></span><select name="evCat" aria-label="${gtEsc(tr('「' + nm + '」的類別', 'Category of "' + nm + '"'))}">${cats.map(c => `<option value="${gtEsc(c.id)}"${kdCat(k).id === c.id ? ' selected' : ''}>${gtEsc(c.name)}</option>`).join('')}</select></td>`
      + `<td><select name="evStatus" aria-label="${gtEsc(tr('「' + nm + '」的狀態', 'Status of "' + nm + '"'))}">${st.map(([v, t]) => `<option value="${v}"${k.status === v ? ' selected' : ''}>${t}</option>`).join('')}</select>${kdWas(k) !== null ? `<small>${tr('原 ', 'was ')}${k.was.slice(5).replace('-', '/')}</small>` : ''}</td>`
      + `<td class="v2f-ev-left">${gtEsc(left)}</td>`
      + `<td><button type="button" class="v2f-ev-del" data-evact="del" aria-label="${gtEsc(tr('刪除「' + nm + '」', 'Delete "' + nm + '"'))}" title="${tr('刪除', 'Delete')}">${KD_TRASH}</button></td></tr>`;
  };
  return `<div class="v2f-ev-list"><table><thead><tr><th>${tr('日期', 'Date')}</th><th>${tr('名稱', 'Name')}</th><th>${tr('案子', 'Project')}</th><th>${tr('類別', 'Category')}</th><th>${tr('狀態', 'Status')}</th><th>${tr('距今', 'From today')}</th><th><span class="v2f-sr">${tr('刪除', 'Delete')}</span></th></tr></thead>`
    + `<tbody>${ks.map(row).join('')}</tbody></table><button type="button" class="v2f-ev-addrow" data-evact="addrow">${tr('＋ 新增一列', '+ Add a row')}</button>`
    + `<p class="v2f-ev-tip">${tr('Enter 跳到下一列的名稱；最後一列按 Enter 會新增一列。', 'Enter goes to the next name; on the last row it adds a row.')}</p></div>`;
}
// a new row: the day after the last one, its project and category, named by typing
function evAddRow() {
  const ks = kdShown().slice().sort((a, b) => a.date.localeCompare(b.date)), last = ks[ks.length - 1];
  const id = kdAdd({ title: '', date: last ? kdIso(gtDay(last.date) + 1) : kdIso(gtToday()), cat: last ? last.cat : kdCats()[0].id, proj: last && kdProj(last) ? last.proj : '' });
  if (id) { EV.focus = { kd: id, name: 'evTitle' }; evDraw(true); }
  return id;
}
// KD12 (使用者 2026-12-10: 範例請用車用): four automotive display programmes around today, with the dates a display
// supplier tracks (DV / PV, AEC-Q100, PPAP, SOP); one moved, one past and not done, one past the six-month window
const EV_SAMPLE_PROJS = [['12.3" 數位儀表', '12.3" digital cluster', '客戶 A · Tier 1', 'Customer A · Tier 1'], ['15.6" 中控大屏', '15.6" centre display', '客戶 B · OEM', 'Customer B · OEM'],
  ['W-HUD 抬頭顯示', 'W-HUD head-up display', '客戶 C', 'Customer C'], ['電子後視鏡 CMS', 'Camera monitor system', '客戶 D', 'Customer D']];
const EV_SAMPLE = [
  [0, -30, 'customer', 'Kickoff', 'Kickoff', 'done'], [0, -5, 'verify', 'DV 報告', 'DV report'], [0, 6, 'ship', 'B 樣送樣', 'B samples'], [0, 20, 'customer', '客戶 Gate 2', 'Customer gate 2'], [0, 48, 'verify', 'PV 測試', 'PV test'], [0, 75, 'customer', 'PPAP 提交', 'PPAP'], [0, 95, 'prod', 'SOP', 'SOP'],
  [1, -18, 'verify', 'EMC 預測', 'EMC pre-scan', 'done'], [1, 9, 'verify', 'AEC-Q100', 'AEC-Q100', 'moved', -7], [1, 10, 'ship', 'C 樣送樣', 'C samples'], [1, 34, 'customer', 'Design freeze', 'Design freeze'], [1, 62, 'prod', '試產 PP', 'Pilot PP'], [1, 200, 'ship', '量產出貨', 'Volume shipment'],
  [2, 3, 'customer', 'Design review', 'Design review'], [2, 4, 'verify', 'ESD 測試', 'ESD test'], [2, 26, 'ship', 'A 樣寄出', 'A samples'], [2, 55, 'verify', 'DV 測試', 'DV test'], [2, 90, 'customer', '客戶 Gate 3', 'Customer gate 3'],
  [3, -10, 'prod', '治具到位', 'Fixtures ready', 'done'], [3, 13, 'verify', '環境測試', 'Environmental test'], [3, 40, 'ship', 'B 樣交付', 'B samples'], [3, 70, 'verify', '功能安全稽核', 'Functional safety audit'], [3, 110, 'prod', 'SOP', 'SOP']];
function evSample() {
  if (kdLimitReached(EV_SAMPLE.length)) return;
  const t = gtToday(), base = Date.now().toString(36), projs = kdProjs().map(p => ({ ...p })), pid = EV_SAMPLE_PROJS.map(([n, en, sub, subEn], i) => {
    const name = tr(n, en), p = projs.find(x => x.name === name);
    if (p) return p.id;
    projs.push({ id: 'ps' + base + i, name, sub: tr(sub, subEn) });
    return 'ps' + base + i;
  });
  const ks = EV_SAMPLE.map(([p, n, cat, title, en, status = 'todo', was = null], j) => ({ id: 'k' + base + j, title: tr(title, en), date: kdIso(t + n), cat, status, was: was === null ? null : kdIso(t + n + was), scope: 'all', proj: pid[p] }));
  model.keyDateProjects = kdProjsClean(projs);
  model.keyDates = [...(model.keyDates || []), ...kdClean(ks)];
  // KD6: a schedule with categories of its own gets the built-in ones the sample uses
  if (Array.isArray(model.keyDateCats) && model.keyDateCats.length) for (const id of KD_DEFAULT_IDS) if (!model.keyDateCats.some(c => c.id === id)) model.keyDateCats.push({ id, name: '', color: KD_BUILTIN[id][2] });
  EV.start = null;
  render(); commit();
  notify(tr('已載入車用範例：' + EV_SAMPLE_PROJS.length + ' 個案子、' + ks.length + ' 個事件；可復原。', 'Automotive sample loaded: ' + EV_SAMPLE_PROJS.length + ' projects, ' + ks.length + ' dates; you can undo.'));
}
// the picture for the export dialog: the window and the way shown (清單 gives the 時間刻度)
function afEventsSvg(transparent = false) {
  const W = 1400, c = kdShown().length ? (EV.mode === 'grid' ? evGridSvg(W) : evScale(W)) : null;
  if (!c) throw Error(tr('請先新增關鍵日期，再預覽或匯出圖片。', 'Add a key date first, then preview or export.'));
  const M = 24, TOP = 70, LG = 34, width = W + 2 * M, height = TOP + c.H + LG + M, { a, b } = evRange(), inside = kdShown().filter(k => { const d = gtDay(k.date); return d >= a && d < b; }).length;
  let lx = M + 60, leg = '';
  for (const cat of kdCats().filter(x => kdShown().some(k => kdCat(k).id === x.id))) { leg += `<path d="M${lx + 6} ${-6}L${lx + 12} 0L${lx + 6} 6L${lx} 0Z" fill="${gtEsc(cat.color)}"/><text x="${lx + 17}" y="4" font-size="12" fill="#33414F">${gtEsc(cat.name)}</text>`; lx += 34 + evMeasure(cat.name); }
  if (kdShown().some(k => kdWas(k) !== null) && EV.mode !== 'grid') { const t = tr('原日期（已延期）', 'Original date (moved)'); leg += `<path d="M${lx + 6} ${-6}L${lx + 12} 0L${lx + 6} 6L${lx} 0Z" fill="#ffffff" stroke="#4F6175" stroke-width="1.5"/><text x="${lx + 17}" y="4" font-size="12" fill="#33414F">${t}</text>`; }   // KD5
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${gtxFont()}">`
    + (transparent ? '' : `<rect x="0" y="0" width="${width}" height="${height}" fill="#fff"/>`)
    + `<text x="${M}" y="${M + 18}" font-size="18" font-weight="700" fill="#14202C">${gtEsc(currentDesign()?.name || tr('事件時程', 'Event schedule'))}</text>`
    + `<text x="${M}" y="${M + 40}" font-size="12" fill="#607386">${gtEsc(evStart().replace('-', '/') + ' – ' + evMonthAdd(evStart(), EV.span - 1).replace('-', '/') + ' · ' + tr(inside + ' 個事件', inside + ' key dates') + (EV.rows === 'cat' ? tr(' · 依類別', ' · by category') : tr(' · 依案子', ' · by project')) + kdHiddenNote())}</text>`
    + `<g class="v2f-ev-chart" transform="translate(${M},${TOP})">${c.svg}</g>`
    + `<g class="v2f-ev-legend" transform="translate(0,${TOP + c.H + 18})"><text x="${M}" y="4" font-size="12" font-weight="600" fill="#4F6175">${tr('類別', 'Categories')}</text>${leg}</g></svg>`;
  return { source: svg, width, height };
}
window.afEventsSvg = afEventsSvg;
// on screen
function evBox() {
  const view = document.getElementById('view');
  if (!view) return null;
  let box = view.querySelector(':scope > .v2f-events');
  if (!box) {
    box = document.createElement('div'); box.className = 'v2f-events';
    for (const t of ['pointerdown', 'mousedown', 'dblclick', 'contextmenu', 'wheel']) box.addEventListener(t, e => e.stopPropagation());
    box.addEventListener('click', e => {
      e.stopPropagation();
      const set = e.target.closest('[data-evset]');
      if (set) { const [key, v] = set.dataset.evset.split(':'); EV[key] = key === 'span' ? Number(v) : v; evDraw(true); return; }
      const act = e.target.closest('[data-evact]')?.dataset.evact;
      if (act === 'prev' || act === 'next') { EV.start = evMonthAdd(evStart(), act === 'prev' ? -1 : 1); evDraw(true); return; }
      if (act === 'today') { EV.start = evMonthAdd(kdIso(gtToday()).slice(0, 7), -1); evDraw(true); return; }
      if (act === 'csv') { downloadBlob(new Blob([evCsv()], { type: 'text/csv;charset=utf-8' }), evFile() + '.csv'); notify(tr('已匯出事件清單（CSV）。', 'Exported the event list (CSV).')); return; }
      if (act === 'add') { kdNew(); return; }
      if (act === 'addrow') { evAddRow(); return; }
      if (act === 'del') { const id = e.target.closest('[data-kd]')?.dataset.kd, k = kdFind(id); if (k && kdRemove(id)) { if (KDE.sel === id) kdSelect(null); kdDeleted(k.title); } return; }
      if (act === 'sample') { evSample(); return; }
      // a date outside the window: move the window there and select it
      const j = e.target.closest('.v2f-ev-jump'); if (j) { const k = kdFind(j.dataset.kd); if (k) { evShow(k); kdSelect(k.id); } return; }
      const k = e.target.closest('[data-kd]'); if (k) kdSelect(k.dataset.kd);
    });
    // KD8: the list's fields save on change; Enter goes down the names, and adds a row after the last
    box.addEventListener('change', e => {
      const id = e.target.closest('[data-kd]')?.dataset.kd, k = kdFind(id);
      if (!k) return;
      const v = e.target.value;
      if (e.target.name === 'evDate' && scheduleDay(v) !== null && v !== k.date) kdUpdate(id, { date: v });
      else if (e.target.name === 'evTitle' && v.trim() !== k.title) kdUpdate(id, { title: v.trim() });
      else if (e.target.name === 'evProj' && v !== (kdProj(k) ? k.proj : '')) kdUpdate(id, { proj: v });
      else if (e.target.name === 'evCat' && v !== k.cat) kdUpdate(id, { cat: v });
      else if (e.target.name === 'evStatus' && v !== k.status) kdSetStatus(k, v);
    });
    box.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || e.target.name !== 'evTitle') return;
      e.preventDefault();
      const next = e.target.closest('tr')?.nextElementSibling;
      e.target.dispatchEvent(new Event('change', { bubbles: true }));
      if (next) { EV.focus = { kd: next.dataset.kd, name: 'evTitle' }; box.querySelector(`[data-kd="${CSS.escape(next.dataset.kd)}"] [name="evTitle"]`)?.focus(); }
      else evAddRow();
    });
    view.append(box);
  }
  return box;
}
// bring a key date into the window (from the month before it)
function evShow(k) {
  const { a, b } = evRange(), d = gtDay(k.date);
  if (d < a || d >= b) { EV.start = evMonthAdd(k.date.slice(0, 7), -1); evDraw(true); }
}
// SQ7: the way the board is drawn (mode, rows, window) belongs to the design; another schedule starts from the defaults
const EV_BY = new Map(), EV_KEYS = ['mode', 'rows', 'start', 'span'];
function evDesign() {
  const id = currentDesign()?.id || '';
  if (EV.design === id) return;
  if (EV.design !== undefined) EV_BY.set(EV.design, Object.fromEntries(EV_KEYS.map(k => [k, EV[k]])));
  Object.assign(EV, EV_BY.get(id) || { mode: 'scale', rows: 'proj', start: null, span: 6 });
  EV.design = id;
}
function evDraw(force = false) {
  evDesign();
  EV.q = 0;
  const on = evActive();
  if (on) document.documentElement.dataset.afEvents = '1'; else delete document.documentElement.dataset.afEvents;
  const view = document.getElementById('view');
  if (view) for (const el of view.children) {
    if (el.classList.contains('v2f-events')) continue;
    if (on && !el.inert) { el.inert = true; el.dataset.v2fEvInert = '1'; }
    else if (!on && el.dataset.v2fEvInert) { el.inert = false; delete el.dataset.v2fEvInert; }
  }
  const box = on ? evBox() : null;
  if (!box) return;
  const W = Math.max(720, (box.clientWidth || 900) - 34), sig = [W, EV.mode, EV.rows, evStart(), EV.span, JSON.stringify(model.keyDates || []), JSON.stringify(model.keyDateCats || []), JSON.stringify(model.keyDateProjects || []), [...KD_HIDDEN].join(), KDE.sel, gtToday(), tr('zh', 'en')].join('|');
  if (!force && box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  const all = kdList(), seg = (key, name, opts) => `<div class="af2-seg" role="radiogroup" aria-label="${name}">${opts.map(([v, t]) => `<button type="button" role="radio" data-evset="${key}:${v}" aria-checked="${String(EV[key]) === String(v)}">${t}</button>`).join('')}</div>`;
  const bar = `<div class="v2f-ev-bar">${seg('mode', tr('畫法', 'Show as'), [['scale', tr('時間刻度', 'Timeline')], ['grid', tr('月份格', 'Months')], ['list', tr('清單', 'List')]])}`
    + (EV.mode === 'list' ? '' : seg('rows', tr('分列', 'Rows'), [['proj', tr('依案子', 'By project')], ['cat', tr('依類別', 'By category')]])
      + `<span class="v2f-ev-nav"><button type="button" class="af2-tool" data-evact="prev" aria-label="${tr('往前一個月', 'One month earlier')}">‹</button><b>${evStart().replace('-', '/')} – ${evMonthAdd(evStart(), EV.span - 1).replace('-', '/')}</b><button type="button" class="af2-tool" data-evact="next" aria-label="${tr('往後一個月', 'One month later')}">›</button><button type="button" class="af2-tool" data-evact="today">${tr('今天', 'Today')}</button></span>`
      + seg('span', tr('範圍', 'Window'), [[3, tr('3 個月', '3 mo')], [6, tr('6 個月', '6 mo')], [12, tr('12 個月', '12 mo')]]))
    + `<span class="v2f-ev-fill"></span><button type="button" class="af2-tool" data-evact="csv"${all.length ? '' : ' disabled'}>${tr('匯出 CSV', 'Export CSV')}</button></div>`;   // 案子 and 類別 are managed from the overview (59l) and a key date's panel
  let body, c = null;
  if (!all.length) body = `<div class="v2f-ev-empty"><strong>${tr('還沒有事件', 'No dates yet')}</strong><p>${tr('事件總表把各案子的客戶 Gate、生產、出貨、正式驗證這些日子排在同一張時間表上：每列一個案子，一眼看出每件事落在哪一天。它和時間軸、甘特的任務分開，不影響任務的排程。', 'The event board puts each project\'s customer gates, production, shipments and qualification on one calendar: a row per project, each date where it falls. It is apart from the tasks of the timeline and the Gantt chart.')}</p><div>${EV.mode === 'list' ? `<button type="button" class="af2-tool is-primary" data-evact="addrow">${tr('＋ 新增一列', '+ Add a row')}</button>` : `<button type="button" class="af2-tool is-primary" data-evact="add">${tr('＋ 新增事件', '+ Add a date')}</button>`}<button type="button" class="af2-tool" data-evact="sample">${tr('載入車用範例', 'Load the automotive sample')}</button></div></div>`;
  else if (EV.mode === 'list') body = evListHtml();
  else if (EV.mode === 'grid') body = `<div class="v2f-ev-frame">${evGridHtml()}</div>`;
  else { c = evScale(W, true); body = c ? `<div class="v2f-ev-frame"><svg class="v2f-ev-svg" width="${c.W}" height="${c.H}" role="img" aria-label="${tr('事件時間刻度圖', 'Event timeline')}" font-family="${gtxFont()}">${c.svg}</svg></div>` : `<p class="v2f-ev-none">${tr('所有類別都已隱藏。', 'Every category is hidden.')}</p>`; }
  // the list is redrawn after each change: keep the focus (and the caret) on the same field of the same row
  const ae = document.activeElement, keep = EV.focus || (box.contains(ae) && ae.closest?.('[data-kd]') && ae.name ? { kd: ae.closest('[data-kd]').dataset.kd, name: ae.name, pos: ae.selectionStart ?? null } : null);
  EV.focus = null;
  box.innerHTML = bar + body;
  EV.geo = c ? c.geo : null;
  if (keep) { const f = box.querySelector(`[data-kd="${CSS.escape(keep.kd)}"] [name="${keep.name}"]`); if (f) { f.focus(); if (keep.pos != null && f.setSelectionRange) try { f.setSelectionRange(keep.pos, keep.pos); } catch (e) {} } }
  for (const el of box.querySelectorAll('.v2f-ev-kd')) el.classList.toggle('sel', el.dataset.kd === KDE.sel);
}
{
  const queue = () => { if (!EV.q) EV.q = requestAnimationFrame(() => evDraw()); };
  const ours = m => m.target.closest?.('.v2f-events') || [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && n.classList?.contains('v2f-events'));
  new MutationObserver(ms => { if (ms.every(ours)) return; queue(); }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('af-schedule-view', queue);
  window.addEventListener('resize', queue);
  queue();
  const css = document.createElement('style');
  css.textContent = `.v2f-events{display:none!important}
html[data-af-events] #view>.v2f-events{display:block!important;position:absolute;inset:0;z-index:6;overflow:auto;background:#fff;color:#14202C;padding:12px 16px}
html[data-af-events] .af2-cmdbar :is([data-cmd="auto"],[data-cmd="snap"],[data-cmd="text"],[data-cmd="add"],[data-cmd="branch"],.v2f-datescale,.v2f-gt-foldbtn),html[data-af-events] #view>.zoomtools,html[data-af-events] #af2-layer .af2-selbar{display:none!important}
.v2f-ev-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 12px}.v2f-ev-fill{flex:1}
.v2f-ev-bar .af2-seg button{padding-left:10px!important;padding-right:10px!important;min-width:0!important}.v2f-ev-bar>.af2-tool[data-evact=csv]{margin-left:auto}
.v2f-ev-nav{display:inline-flex;align-items:center;gap:2px}.v2f-ev-nav b{padding:0 4px;text-align:center;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}
.v2f-ev-nav .af2-tool[data-evact=prev],.v2f-ev-nav .af2-tool[data-evact=next]{min-width:32px;justify-content:center;font-size:16px}
.v2f-ev-frame{border:1px solid #DCE3EC;border-radius:10px;overflow:auto;max-width:100%}
.v2f-ev-svg{display:block;user-select:none;-webkit-user-select:none}.v2f-ev-svg .v2f-ev-kd,.v2f-ev-svg .v2f-ev-jump{cursor:pointer}.v2f-ev-svg .v2f-ev-kd:hover text,.v2f-ev-svg .v2f-ev-jump:hover text{text-decoration:underline}
.v2f-ev-svg .v2f-ev-kd.sel path{stroke:#14202C;stroke-width:2.5}.v2f-ev-svg .v2f-ev-kd.sel text{font-weight:700}.v2f-ev-svg .v2f-ev-row{cursor:copy}.v2f-ev-svg .v2f-ev-hint{pointer-events:none}
.v2f-ev-grid{display:grid;min-width:720px}.v2f-ev-grid>div{border-bottom:1px solid #DCE3EC;padding:8px 10px}
.v2f-ev-grid .h{font-size:13px;font-weight:700;color:#4F6175;background:#fff;position:sticky;top:0;z-index:1}.v2f-ev-grid .now{background:#F1F5FA}
.v2f-ev-grid .rn{border-right:1px solid #DCE3EC}.v2f-ev-grid .rn strong{display:flex;align-items:center;gap:7px;font-size:14px}.v2f-ev-grid .rn strong.none{color:#4F6175}.v2f-ev-grid .rn strong i{width:9px;height:9px;transform:rotate(45deg);flex:none}.v2f-ev-grid .rn span{display:block;font-size:12px;color:#607386}
.v2f-ev-grid .c{border-left:1px solid #EEF1F5;display:flex;flex-direction:column;gap:3px;min-height:44px;cursor:copy}
.v2f-ev-chip{display:flex;align-items:baseline;gap:6px;border:0;background:none;padding:2px 4px;margin:0 -4px;border-radius:5px;font:13px var(--af-ui);color:#14202C;text-align:left;cursor:pointer}
.v2f-ev-chip:hover{background:#F3F6FA}.v2f-ev-chip i{flex:none;width:8px;height:8px;transform:rotate(45deg) translateY(-1px)}.v2f-ev-chip b{font-variant-numeric:tabular-nums;min-width:1.6em}
.v2f-ev-chip.done{opacity:.7}.v2f-ev-chip.late b{color:#B4362B}.v2f-ev-chip.soon b{text-decoration:underline;text-underline-offset:3px}.v2f-ev-chip.sel{background:#E9F0F7}
.v2f-ev-chip:focus-visible{outline:2px solid #2B5C8A;outline-offset:1px}
.v2f-ev-out{margin:8px 10px;font-size:12px;color:#4F6175}
.v2f-ev-list{max-width:1100px}.v2f-ev-list table{border-collapse:collapse;width:100%;font-size:13px;table-layout:fixed}
.v2f-ev-list th,.v2f-ev-list td{text-align:left;padding:4px 6px;border-bottom:1px solid #EEF1F5;vertical-align:middle}.v2f-ev-list th{padding:8px 6px;font-size:12px;color:#4F6175;font-weight:600}
.v2f-ev-list th:nth-child(1){width:150px}.v2f-ev-list th:nth-child(3){width:170px}.v2f-ev-list th:nth-child(4){width:140px}.v2f-ev-list th:nth-child(5){width:130px}.v2f-ev-list th:nth-child(6){width:90px}.v2f-ev-list th:nth-child(7){width:40px}
.v2f-ev-list tbody tr:hover{background:#F7F9FB}.v2f-ev-list tbody tr:focus-within{background:#F3F6FA}.v2f-ev-list tr.sel{background:#E9F0F7}
.v2f-ev-list td:nth-child(4){display:flex;align-items:center;gap:6px}.v2f-ev-sw{flex:none;width:10px;height:10px;border-radius:2px}
.v2f-ev-list :is(input,select){width:100%;height:30px;padding:0 6px;border:1px solid transparent;border-radius:6px;background:transparent;font:500 13px var(--af-ui);color:#14202C;min-width:0}
.v2f-ev-list :is(input,select):hover{border-color:#DCE3EC;background:#fff}.v2f-ev-list :is(input,select):focus{border-color:#2B5C8A;background:#fff;outline:none;box-shadow:0 0 0 2px rgba(43,92,138,.18)}
.v2f-ev-list input::placeholder{color:#607386}.v2f-ev-list td:nth-child(5) small{display:block;padding:0 6px;font-size:12px;color:#607386}
.v2f-ev-left{font-size:12px;color:#4F6175;white-space:nowrap}.v2f-ev-list tr.late .v2f-ev-left{color:#B8321F;font-weight:600}
.v2f-ev-del{display:grid;place-items:center;width:30px;height:30px;padding:0;border:0;border-radius:6px;background:none;color:#607386;cursor:pointer}.v2f-ev-del:hover{background:#FCEFED;color:#B4362B}.v2f-ev-del:focus-visible{outline:2px solid #2B5C8A;outline-offset:1px}
.v2f-ev-addrow{margin:8px 0 0;height:32px;padding:0 12px;border:1px dashed #9FB3C8;border-radius:7px;background:#fff;color:#2B5C8A;font:600 13px var(--af-ui);cursor:pointer}.v2f-ev-addrow:hover{background:#F3F6FA}.v2f-ev-addrow:focus-visible{outline:2px solid #2B5C8A;outline-offset:2px}
.v2f-ev-tip{margin:6px 0 0;font-size:12px;color:#607386}.v2f-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.v2f-ev-empty{max-width:460px;margin:48px auto;border:1px solid #DCE3EC;border-radius:10px;padding:18px 20px}.v2f-ev-empty strong{display:block;font-size:15px;margin-bottom:6px}.v2f-ev-empty p{margin:0 0 14px;font-size:13px;line-height:1.6;color:#4F6175}.v2f-ev-empty div{display:flex;gap:8px;flex-wrap:wrap}
.v2f-ev-none{font-size:13px;color:#4F6175}`;
  document.head.append(css);
}
window.afEvents = {
  draw: () => evDraw(true), mode: m => { if (m) { EV.mode = m; evDraw(true); } return EV.mode; }, rowsBy: r => { if (r) { EV.rows = r; evDraw(true); } return EV.rows; },
  window: (start, span) => { if (start) EV.start = start; if (span) EV.span = span; evDraw(true); return { start: evStart(), span: EV.span }; },
  csv: evCsv, sample: evSample, rows: () => evRows().map(r => r.slice(0, 6)),
};
