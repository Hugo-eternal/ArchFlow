/**
 * @patch KD4
 * @title 事件時程檢視：「時間軸｜甘特｜事件」的事件檢視依類別分泳道畫關鍵日期，標籤上下錯開、太近的合併成「+N」（滑過列出全部），已過且完成淡化、已過未完成標紅、14 天內加粗；可切換成清單、匯出 CSV 與圖片；沒有關鍵日期時可「載入範例事件」
 * @layer shell
 * @anchor editor #view
 */
/* KD4 (使用者 2026-12-10; proposal docs/demo/schedule-key-dates.html). A schedule that is only separate dates —
 * shipments, submissions, reviews — reads best by category, not as tasks: the third view 事件 (the view segment, 57;
 * kept in the design like 甘特: engine L547 / L555 / L559, 56) draws one lane per category with its key dates on a
 * true time scale. Names go above and below the lane line in turn; dates closer than a marker merge into one with
 * 「+N」, whose tooltip lists them all. Done and past is faded, past and not done is red, within 14 days is bold; a
 * dashed line marks today. 清單 shows the same dates as a table (date order, with category, status and time left);
 * 匯出 CSV writes that table (UTF-8 with BOM for Excel); the export dialog makes the picture (engine L390 asks
 * window.afEventsSvg). Pressing a date selects it (KD2's panel); the toolbar keeps 新增關鍵日期 and hides the task tools.
 * Without key dates the view says what it is for, with 新增關鍵日期 and 載入範例事件 (a sample shipping and review
 * plan around today) — in place of a start-screen template, whose list the shell builds itself. */
const EV = { mode: 'chart', q: 0, focus: null, geo: null };
const evActive = () => typeof isSchedule === 'function' && isSchedule() && window.afScheduleView?.() === 'events' && !document.querySelector('#startScreen:not([hidden])');
// the chart for a width: lanes per category in use, a true time scale; also the picture (all styles as attributes).
// KD8 `edit` (on screen): a lane for every shown category, empty ones too, with a band to double-click and drop on (59l)
function evChart(W, edit = false) {
  const ks = kdShown().slice().sort((a, b) => a.date.localeCompare(b.date));
  if (!ks.length) return null;
  const cats = kdCats().filter(c => edit ? !KD_HIDDEN.has(c.id) : ks.some(k => kdCat(k).id === c.id)), today = gtToday(), ds = ks.flatMap(k => kdWas(k) === null ? [gtDay(k.date)] : [gtDay(k.date), kdWas(k)]);   // KD5: and where moved dates were
  let a = Math.min(...ds), b = Math.max(...ds);
  if (today >= a - 90 && today <= b + 90) { a = Math.min(a, today); b = Math.max(b, today); }
  a -= 10; b += 10;
  const LW = 112, R = 24, HH = 40, LH = 76, X = d => LW + (d - a) / (b - a) * (W - LW - R), H = HH + cats.length * LH + 12;
  let s = `<rect x="0" y="0" width="${W}" height="${HH}" fill="#ffffff"/><line x1="${LW}" x2="${W - R}" y1="${HH}" y2="${HH}" stroke="#DCE3EC"/>`;
  // months (quarters when months are tight)
  const per = (W - LW - R) / ((b - a) / 30.4), step = per < 44 ? 3 : 1;
  for (let t = new Date(Date.UTC(new Date(a * 864e5).getUTCFullYear(), new Date(a * 864e5).getUTCMonth(), 1)); t.getTime() / 864e5 <= b; t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1))) {
    if (t.getUTCMonth() % step) continue;
    const d = t.getTime() / 864e5; if (d < a) continue;
    const x = X(d), first = t.getUTCMonth() === 0 || d - a < 31 * step;
    s += `<line x1="${x}" x2="${x}" y1="${HH - 8}" y2="${H - 12}" stroke="#EEF1F5"/><text x="${x + 4}" y="${HH - 14}" font-size="12" fill="${first ? '#14202C' : '#607386'}"${first ? ' font-weight="600"' : ''}>${first ? tr(t.getUTCFullYear() + ' 年 ' + (t.getUTCMonth() + 1) + ' 月', t.toLocaleString('en', { month: 'short', timeZone: 'UTC' }) + ' ' + t.getUTCFullYear()) : tr(t.getUTCMonth() + 1 + ' 月', t.toLocaleString('en', { month: 'short', timeZone: 'UTC' }))}</text>`;
  }
  cats.forEach((c, i) => {
    const y = HH + i * LH + LH / 2 + 4, col = gtEsc(c.color);
    s += `<text x="12" y="${y + 4}" font-size="13" font-weight="700" fill="#14202C">${gtEsc(gtxFit(c.name, LW - 20))}</text><line x1="${LW}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#DCE3EC" stroke-width="2"/>`;
    if (edit) s += `<rect class="v2f-ev-lane" data-cat="${gtEsc(c.id)}" x="${LW}" y="${HH + i * LH}" width="${W - R - LW}" height="${LH}" fill="transparent"/>`
      + (ks.some(k => kdCat(k).id === c.id) ? '' : `<text class="v2f-ev-hint" x="${LW + 10}" y="${y - 10}" font-size="12" fill="#607386">${tr('雙擊這一列新增「' + c.name + '」事件', 'Double-click this lane to add a “' + c.name + '” date')}</text>`);
    for (const k of ks) if (kdCat(k).id === c.id && kdWas(k) !== null) s += `<g${k.status === 'done' && gtDay(k.date) < today ? ' opacity="0.45"' : ''}>${kdMoveSvg(X(kdWas(k)), X(gtDay(k.date)), y, col)}</g>`;   // KD5
    const groups = [];
    for (const k of ks.filter(k => kdCat(k).id === c.id)) { const x = X(gtDay(k.date)), g = groups[groups.length - 1]; if (g && x - g.x < 14) g.ks.push(k); else groups.push({ x, ks: [k] }); }
    groups.forEach((g, j) => {
      const k = g.ks[0], d = gtDay(k.date), past = d < today, done = g.ks.every(x => x.status === 'done'), late = past && !done, soon = !past && d - today <= 14;
      const up = j % 2 === 0, ty = up ? y - 14 : y + 26, anchor = g.x > W - R - 60 ? 'end' : g.x < LW + 40 ? 'start' : 'middle';
      const tip = g.ks.map(x => x.date.replace(/-/g, '/') + ' ' + (x.title || '') + (kdWas(x) !== null ? tr('（原 ' + x.was.replace(/-/g, '/') + '）', ' (was ' + x.was.replace(/-/g, '/') + ')') : '')).join('\n');
      s += `<g class="v2f-ev-kd" data-kd="${gtEsc(k.id)}"${done && past ? ' opacity="0.45"' : ''}><title>${gtEsc(tip)}</title>`
        + `<path d="M${g.x} ${y - 8}L${g.x + 8} ${y}L${g.x} ${y + 8}L${g.x - 8} ${y}Z" fill="${done ? '#ffffff' : col}" stroke="${late ? '#B8321F' : col}" stroke-width="${late || done ? 2 : 1.5}"/>`
        + (g.ks.length > 1 ? `<rect x="${g.x + 10}" y="${y - 9}" width="28" height="18" rx="9" fill="#ffffff" stroke="${col}"/><text x="${g.x + 24}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#14202C">+${g.ks.length - 1}</text>` : '')
        + `<text x="${g.x}" y="${ty}" text-anchor="${anchor}" font-size="12" font-weight="${soon || late ? 700 : 500}" fill="${late ? '#B8321F' : '#14202C'}" stroke="#ffffff" stroke-width="4" paint-order="stroke">${gtEsc(gtxFit(k.title || tr('（未命名）', '(untitled)'), 150))}</text></g>`;
    });
  });
  if (today >= a && today <= b) { const x = X(today); s += `<line x1="${x}" x2="${x}" y1="${HH}" y2="${H - 12}" stroke="#33414F" stroke-dasharray="3 3"/><text x="${x + 4}" y="${H - 16}" font-size="12" font-weight="600" fill="#33414F" stroke="#ffffff" stroke-width="4" paint-order="stroke">${tr('今天', 'Today')} ${gtMD(today)}</text>`; }
  return { svg: s, W, H, cats, ks, geo: { a, b, LW, R, HH, LH, W, X, inv: x => a + (x - LW) / (W - LW - R) * (b - a) } };
}
const evRows = () => kdShown().slice().sort((a, b) => a.date.localeCompare(b.date)).map(k => {
  const d = gtDay(k.date) - gtToday();
  return [k.date.replace(/-/g, '/'), k.title || '', kdCat(k).name, k.status === 'done' ? tr('已完成', 'Done') : k.status === 'moved' ? tr('已延期', 'Moved') + (kdWas(k) !== null ? tr('（原 ' + k.was.replace(/-/g, '/') + '）', ' (was ' + k.was.replace(/-/g, '/') + ')') : '') : tr('未到', 'Upcoming'), k.status === 'done' ? '' : d === 0 ? tr('今天', 'today') : d > 0 ? tr('剩 ' + d + ' 天', d + ' days left') : tr('已過 ' + -d + ' 天', -d + ' days ago'), k.id, d < 0 && k.status !== 'done'];
});
// KD8: the list is where many dates are typed in: every row is its fields, 「＋ 新增一列」 adds the next one
function evListHtml() {
  const ks = kdShown().slice().sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)), today = gtToday(), cats = kdCats();
  const st = [['todo', tr('未到', 'Upcoming')], ['moved', tr('已延期', 'Moved')], ['done', tr('已完成', 'Done')]];
  const row = k => {
    const d = gtDay(k.date) - today, late = d < 0 && k.status !== 'done', left = k.status === 'done' ? '' : d === 0 ? tr('今天', 'today') : d > 0 ? tr('剩 ' + d + ' 天', d + ' days left') : tr('已過 ' + -d + ' 天', -d + ' days ago');
    const nm = k.title || tr('（未命名）', '(untitled)');
    return `<tr data-kd="${gtEsc(k.id)}" class="${k.id === KDE.sel ? 'sel' : ''}${late ? ' late' : ''}">`
      + `<td><input type="date" name="evDate" value="${k.date}" aria-label="${gtEsc(tr('「' + nm + '」的日期', 'Date of “' + nm + '”'))}"></td>`
      + `<td><input name="evTitle" maxlength="60" value="${gtEsc(k.title)}" placeholder="${tr('名稱', 'Name')}" aria-label="${tr('名稱', 'Name')}"></td>`
      + `<td><span class="v2f-ev-sw" style="background:${gtEsc(kdCat(k).color)}"></span><select name="evCat" aria-label="${gtEsc(tr('「' + nm + '」的類別', 'Category of “' + nm + '”'))}">${cats.map(c => `<option value="${gtEsc(c.id)}"${kdCat(k).id === c.id ? ' selected' : ''}>${gtEsc(c.name)}</option>`).join('')}</select></td>`
      + `<td><select name="evStatus" aria-label="${gtEsc(tr('「' + nm + '」的狀態', 'Status of “' + nm + '”'))}">${st.map(([v, t]) => `<option value="${v}"${k.status === v ? ' selected' : ''}>${t}</option>`).join('')}</select>${kdWas(k) !== null ? `<small>${tr('原 ', 'was ')}${k.was.slice(5).replace('-', '/')}</small>` : ''}</td>`
      + `<td class="v2f-ev-left">${gtEsc(left)}</td>`
      + `<td><button type="button" class="v2f-ev-del" data-evact="del" aria-label="${gtEsc(tr('刪除「' + nm + '」', 'Delete “' + nm + '”'))}" title="${tr('刪除', 'Delete')}">${KD_TRASH}</button></td></tr>`;
  };
  return `<div class="v2f-ev-list"><table><thead><tr><th>${tr('日期', 'Date')}</th><th>${tr('名稱', 'Name')}</th><th>${tr('類別', 'Category')}</th><th>${tr('狀態', 'Status')}</th><th>${tr('距今', 'From today')}</th><th><span class="v2f-sr">${tr('刪除', 'Delete')}</span></th></tr></thead>`
    + `<tbody>${ks.map(row).join('')}</tbody></table><button type="button" class="v2f-ev-addrow" data-evact="addrow">${tr('＋ 新增一列', '+ Add a row')}</button>`
    + `<p class="v2f-ev-tip">${tr('Enter 跳到下一列的名稱；最後一列按 Enter 會新增一列。', 'Enter goes to the next name; on the last row it adds a row.')}</p></div>`;
}
// a new row: the day after the last one and its category, named by typing
function evAddRow() {
  const ks = kdShown().slice().sort((a, b) => a.date.localeCompare(b.date)), last = ks[ks.length - 1];
  const id = kdAdd({ title: '', date: last ? kdIso(gtDay(last.date) + 1) : kdIso(gtToday()), cat: last ? last.cat : kdCats()[0].id });
  if (id) { EV.focus = { kd: id, name: 'evTitle' }; evDraw(true); }
  return id;
}
const evHead = () => [tr('日期', 'Date'), tr('名稱', 'Name'), tr('類別', 'Category'), tr('狀態', 'Status'), tr('距今', 'From today')];
function evCsv() {
  const q = v => /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  return '﻿' + [evHead(), ...evRows().map(r => r.slice(0, 5))].map(r => r.map(v => q(String(v))).join(',')).join('\r\n') + '\r\n';
}
const evFile = () => ([projectMeta?.name, currentDesign()?.name].filter(Boolean).join(' - ') || tr('事件時程', 'Event schedule')).replace(/[\\/:*?"<>|]/g, '_').slice(0, 100);
function evSample() {
  const t = gtToday(), add = (n, title, en, cat, st = 'todo') => ({ id: 'k' + t.toString(36) + n, title: tr(title, en), date: kdIso(t + n), cat, status: st, was: null, scope: 'all' });
  model.keyDates = [...(model.keyDates || []), ...kdClean([add(-12, '客戶 Kickoff', 'Customer kickoff', 'customer', 'done'), add(6, '試產開始', 'Pilot run starts', 'prod'), add(13, '正式驗證送樣', 'Qualification samples sent', 'verify'),
    add(20, '樣品 A 寄出', 'Sample A ships', 'ship'), add(21, '樣品 B 寄出', 'Sample B ships', 'ship'), add(34, '客戶 Gate 2', 'Customer gate 2', 'customer'), add(48, '可靠度驗證完成', 'Reliability qualification done', 'verify'),
    add(62, '量產開始', 'Mass production starts', 'prod'), add(76, '量產品出貨', 'First production units ship', 'ship'), add(90, '客戶 Gate 3', 'Customer gate 3', 'customer')])];
  // KD6: a schedule with categories of its own gets the built-in ones the sample uses
  if (Array.isArray(model.keyDateCats) && model.keyDateCats.length) for (const id of KD_DEFAULT_IDS) if (!model.keyDateCats.some(c => c.id === id)) model.keyDateCats.push({ id, name: '', color: KD_BUILTIN[id][2] });
  render(); commit();
  notify(tr('已載入範例事件（10 個關鍵日期）；可復原。', 'Sample events loaded (10 key dates); you can undo.'));
}
// the picture for the export dialog: the design name, the range and count, the chart and the category legend
function afEventsSvg(transparent = false) {
  const c = evChart(1200);
  if (!c) throw Error(tr('請先新增關鍵日期，再預覽或匯出圖片。', 'Add a key date first, then preview or export.'));
  const M = 24, TOP = 70, ds = c.ks.map(k => k.date.replace(/-/g, '/')), LG = 34, width = c.W + 2 * M, height = TOP + c.H + LG + M;
  let lx = M + 112, leg = '';
  for (const cat of c.cats) { leg += `<path d="M${lx + 6} ${-6}L${lx + 12} 0L${lx + 6} 6L${lx} 0Z" fill="${gtEsc(cat.color)}"/><text x="${lx + 17}" y="4" font-size="12" fill="#33414F">${gtEsc(cat.name)}</text>`; lx += 34 + kdMeasure(cat.name); }
  if (c.ks.some(k => kdWas(k) !== null)) { const t = tr('原日期（已延期）', 'Original date (moved)'); leg += `<path d="M${lx + 6} ${-6}L${lx + 12} 0L${lx + 6} 6L${lx} 0Z" fill="#ffffff" stroke="#4F6175" stroke-width="1.5"/><text x="${lx + 17}" y="4" font-size="12" fill="#33414F">${t}</text>`; }   // KD5
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, Microsoft JhengHei, sans-serif">`
    + (transparent ? '' : `<rect x="0" y="0" width="${width}" height="${height}" fill="#fff"/>`)
    + `<text x="${M}" y="${M + 18}" font-size="18" font-weight="700" fill="#14202C">${gtEsc(currentDesign()?.name || tr('事件時程', 'Event schedule'))}</text>`
    + `<text x="${M}" y="${M + 40}" font-size="12" fill="#607386">${gtEsc(ds[0] + ' → ' + ds[ds.length - 1] + ' · ' + tr(c.ks.length + ' 個關鍵日期', c.ks.length + ' key dates'))}</text>`
    + `<g class="v2f-ev-chart" transform="translate(${M},${TOP})">${c.svg}</g>`
    + `<g class="v2f-ev-legend" transform="translate(0,${TOP + c.H + 16})"><text x="${M}" y="4" font-size="12" font-weight="600" fill="#4F6175">${tr('類別', 'Categories')}</text>${leg}</g></svg>`;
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
      const m = e.target.closest('[data-evmode]'); if (m) { EV.mode = m.dataset.evmode; evDraw(true); return; }
      const act = e.target.closest('[data-evact]')?.dataset.evact;
      if (act === 'csv') { downloadBlob(new Blob([evCsv()], { type: 'text/csv;charset=utf-8' }), evFile() + '.csv'); notify(tr('已匯出事件清單（CSV）。', 'Exported the event list (CSV).')); return; }
      if (act === 'add') { kdNew(); return; }
      if (act === 'addrow') { evAddRow(); return; }
      if (act === 'del') { const id = e.target.closest('[data-kd]')?.dataset.kd, k = kdFind(id); if (k && kdRemove(id)) { if (KDE.sel === id) kdSelect(null); notify(tr('已刪除「' + (k.title || tr('（未命名）', '(untitled)')) + '」；可復原。', 'Deleted “' + (k.title || '(untitled)') + '”; you can undo.')); } return; }
      if (act === 'sample') { evSample(); return; }
      if (act === 'timeline') { window.afScheduleView('timeline'); return; }
      const k = e.target.closest('[data-kd]'); if (k) kdSelect(k.dataset.kd);
    });
    // KD8: the list's fields save on change; Enter goes down the names, and adds a row after the last
    box.addEventListener('change', e => {
      const id = e.target.closest('[data-kd]')?.dataset.kd, k = kdFind(id);
      if (!k) return;
      const v = e.target.value;
      if (e.target.name === 'evDate' && scheduleDay(v) !== null && v !== k.date) kdUpdate(id, { date: v });
      else if (e.target.name === 'evTitle' && v.trim() !== k.title) kdUpdate(id, { title: v.trim() });
      else if (e.target.name === 'evCat' && v !== k.cat) kdUpdate(id, { cat: v });
      else if (e.target.name === 'evStatus' && v !== k.status) kdSetStatus(k, v);
    });
    box.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || e.target.name !== 'evTitle') return;
      e.preventDefault();
      const tr0 = e.target.closest('tr'), next = tr0?.nextElementSibling;
      e.target.dispatchEvent(new Event('change', { bubbles: true }));
      if (next) EV.focus = { kd: next.dataset.kd, name: 'evTitle' }, box.querySelector(`[data-kd="${CSS.escape(next.dataset.kd)}"] [name="evTitle"]`)?.focus();
      else evAddRow();
    });
    view.append(box);
  }
  return box;
}
function evDraw(force = false) {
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
  const W = Math.max(560, (box.clientWidth || 900) - 32), sig = [W, EV.mode, JSON.stringify(model.keyDates || []), JSON.stringify(model.keyDateCats || []), [...KD_HIDDEN].join(), KDE.sel, gtToday(), tr('zh', 'en')].join('|');
  if (!force && box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  const all = kdList(), c = EV.mode === 'chart' ? evChart(W, true) : null, rows = evRows();
  const bar = `<div class="v2f-ev-bar"><div class="af2-seg" role="radiogroup" aria-label="${tr('呈現方式', 'Show as')}"><button type="button" role="radio" data-evmode="chart" aria-checked="${EV.mode === 'chart'}">${tr('圖', 'Chart')}</button><button type="button" role="radio" data-evmode="list" aria-checked="${EV.mode === 'list'}">${tr('清單', 'List')}</button></div><span>${tr(all.length + ' 個關鍵日期', all.length + ' key dates')}</span><button type="button" class="af2-tool" data-act="cats" aria-haspopup="dialog">${tr('類別', 'Categories')}</button><button type="button" class="af2-tool" data-evact="csv"${rows.length ? '' : ' disabled'}>${tr('匯出 CSV', 'Export CSV')}</button></div>`;
  let body;
  if (!all.length) body = `<div class="v2f-ev-empty"><strong>${tr('事件時程還沒有關鍵日期', 'No key dates in this event schedule yet')}</strong><p>${tr('事件時程把客戶 Gate、生產、出貨、正式驗證這類獨立的日子依類別排在一條時間軸上，不需要前後關係。也可以在時間軸或甘特圖上和任務一起看。', 'An event schedule puts separate dates — customer gates, production, shipments, qualification — on one time scale by category, with no dependencies. They also show with the tasks in the timeline and the Gantt chart.')}</p><div>${EV.mode === 'list' ? `<button type="button" class="af2-tool is-primary" data-evact="addrow">${tr('＋ 新增一列', '+ Add a row')}</button>` : `<button type="button" class="af2-tool is-primary" data-evact="add">${tr('＋ 新增關鍵日期', '+ Add a key date')}</button>`}<button type="button" class="af2-tool" data-evact="sample">${tr('載入範例事件', 'Load sample events')}</button></div></div>`;
  else if (EV.mode === 'chart') body = c ? `<svg class="v2f-ev-svg" width="${c.W}" height="${c.H}" role="img" aria-label="${tr('事件時程', 'Event schedule')}" font-family="Arial, Microsoft JhengHei, sans-serif">${c.svg}</svg>` : `<p class="v2f-ev-none">${tr('所有類別都已隱藏（在總覽的「關鍵日期」切換）。', 'Every category is hidden (switch them in the overview, under Key dates).')}</p>`;
  else body = evListHtml();
  // the list is redrawn after each change: keep the focus (and the caret) on the same field of the same row
  const a = document.activeElement, keep = EV.focus || (box.contains(a) && a.closest?.('[data-kd]') && a.name ? { kd: a.closest('[data-kd]').dataset.kd, name: a.name, pos: a.selectionStart ?? null } : null);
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
.v2f-ev-bar{display:flex;align-items:center;gap:12px;margin:0 0 10px}.v2f-ev-bar>span{flex:1;font-size:13px;color:#4F6175}
.v2f-ev-svg{display:block;user-select:none;-webkit-user-select:none}.v2f-ev-svg .v2f-ev-kd{cursor:pointer}.v2f-ev-svg .v2f-ev-kd.sel path{stroke:#14202C;stroke-width:3}
.v2f-ev-list{max-width:980px}.v2f-ev-list table{border-collapse:collapse;width:100%;font-size:13px;table-layout:fixed}
.v2f-ev-list th,.v2f-ev-list td{text-align:left;padding:4px 6px;border-bottom:1px solid #EEF1F5;vertical-align:middle}.v2f-ev-list th{padding:8px 6px;font-size:12px;color:#4F6175;font-weight:600}
.v2f-ev-list th:nth-child(1){width:150px}.v2f-ev-list th:nth-child(3){width:150px}.v2f-ev-list th:nth-child(4){width:150px}.v2f-ev-list th:nth-child(5){width:96px}.v2f-ev-list th:nth-child(6){width:40px}
.v2f-ev-list tbody tr:hover{background:#F7F9FB}.v2f-ev-list tbody tr:focus-within{background:#F3F6FA}.v2f-ev-list tr.sel{background:#E9F0F7}
.v2f-ev-list td:nth-child(3){display:flex;align-items:center;gap:6px}.v2f-ev-sw{flex:none;width:10px;height:10px;border-radius:2px}
.v2f-ev-list :is(input,select){width:100%;height:30px;padding:0 6px;border:1px solid transparent;border-radius:6px;background:transparent;font:500 13px var(--af-ui);color:#14202C;min-width:0}
.v2f-ev-list :is(input,select):hover{border-color:#DCE3EC;background:#fff}.v2f-ev-list :is(input,select):focus{border-color:#2B5C8A;background:#fff;outline:none;box-shadow:0 0 0 2px rgba(43,92,138,.18)}
.v2f-ev-list input::placeholder{color:#607386}.v2f-ev-list td:nth-child(4) small{display:block;padding:0 6px;font-size:12px;color:#607386}
.v2f-ev-left{font-size:12px;color:#4F6175;white-space:nowrap}.v2f-ev-list tr.late .v2f-ev-left{color:#B8321F;font-weight:600}
.v2f-ev-del{display:grid;place-items:center;width:30px;height:30px;padding:0;border:0;border-radius:6px;background:none;color:#607386;cursor:pointer}.v2f-ev-del:hover{background:#FCEFED;color:#B4362B}.v2f-ev-del:focus-visible{outline:2px solid #2B5C8A;outline-offset:1px}
.v2f-ev-addrow{margin:8px 0 0;height:32px;padding:0 12px;border:1px dashed #9FB3C8;border-radius:7px;background:#fff;color:#2B5C8A;font:600 13px var(--af-ui);cursor:pointer}.v2f-ev-addrow:hover{background:#F3F6FA}.v2f-ev-addrow:focus-visible{outline:2px solid #2B5C8A;outline-offset:2px}
.v2f-ev-tip{margin:6px 0 0;font-size:12px;color:#607386}.v2f-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.v2f-ev-svg .v2f-ev-lane{cursor:copy}.v2f-ev-svg .v2f-ev-kd{cursor:grab}.v2f-ev-svg .v2f-ev-hint{pointer-events:none}
.v2f-ev-empty{max-width:420px;margin:48px auto;border:1px solid #DCE3EC;border-radius:10px;padding:18px 20px}.v2f-ev-empty strong{display:block;font-size:15px;margin-bottom:6px}.v2f-ev-empty p{margin:0 0 14px;font-size:13px;line-height:1.6;color:#4F6175}.v2f-ev-empty div{display:flex;gap:8px;flex-wrap:wrap}
.v2f-ev-none{font-size:13px;color:#4F6175}`;
  document.head.append(css);
}
window.afEvents = { draw: () => evDraw(true), mode: m => { if (m) { EV.mode = m; evDraw(true); } return EV.mode; }, csv: evCsv, rows: () => evRows().map(r => r.slice(0, 5)) };
