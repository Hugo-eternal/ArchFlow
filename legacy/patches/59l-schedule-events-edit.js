/**
 * @patch KD8
 * @title 事件檢視自成一套：左欄改列事件（依案子或類別分組）、右欄改為事件總覽（數量、未來 14 天、案子、類別、操作說明），不顯示任務與範圍；圖上雙擊列新增、拖曳 ◆ 改日期或上下拖換列、方向鍵微調；月份格雙擊新增；清單逐列編輯
 * @layer shell
 * @anchor editor #inspector
 * @anchor editor #nodeList
 */
/* KD8 (使用者 2026-12-10: 請優化事件的編輯，這裡通常會獨立於時間軸／甘特圖的設計; chose 事件檢視自成一套). In the event
 * view (59i) nothing of the tasks is in the way: a task or text selected in the other views is let go on entering it;
 * the task list on the left gives way to the key dates grouped like the rows (kdNav, 59h); the inspector shows an event
 * overview instead of the task overview — how many, by status, the next 14 days, the projects and the categories
 * (show or hide, count, 管理) and how to edit — and a key date's properties leave out 範圍 and the tasks it crosses
 * (they stay in the data and in the Gantt chart).
 * KD11: the rows are projects (or categories). On the 時間刻度 chart: double-clicking a row (two presses: see
 * evRowPress) adds a key date there (that day, that project or category; a ghost ◆ and the day follow the pointer);
 * dragging a ◆ moves it along the days and, up or down, to another row (a tip says where it goes; Esc puts it back;
 * one undo step). In 月份格, double-clicking a cell adds one in that month (today in this month, else the 1st). With a
 * key date selected, ← → move it a day (Shift: a week; the window follows) and ↑ ↓ to the row above or below. */
const EVE = { drag: null };
const evOn = () => typeof evActive === 'function' && evActive();
const evRowKeys = () => evRowsOf().map(r => r.key);
const evRowPatch = key => EV.rows === 'cat' ? { cat: key } : { proj: key };
const evRowName = key => EV.rows === 'cat' ? (kdCats().find(c => c.id === key)?.name || '') : (kdProjs().find(p => p.id === key)?.name || tr('未分案', 'No project'));
const evRowOfKd = k => EV.rows === 'cat' ? kdCat(k).id : (kdProj(k) ? k.proj : '');
// where the pointer is on the chart: the day (rounded) and the row
function evAt(e) {
  const svg = document.querySelector('#view > .v2f-events svg.v2f-ev-svg'), g = EV.geo;
  if (!svg || !g || !g.rows.length) return null;
  const r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const day = Math.round(g.inv(Math.max(g.LW, Math.min(g.W - g.R, x)))), row = g.rows.find(o => y >= o.y && y < o.y + o.h) || (y < g.HH ? g.rows[0] : g.rows[g.rows.length - 1]);
  const color = EV.rows === 'cat' ? kdCats().find(c => c.id === row.key)?.color : kdCats()[0].color;
  return { day, row: row.key, rowY: row.y, x: g.X(day), y: row.y + 24, color: color || '#4F6175', inside: x >= g.LW && x <= g.W - g.R && y >= g.HH && y < g.rows[g.rows.length - 1].y + g.rows[g.rows.length - 1].h };
}
// the ghost ◆ under the pointer
function evGhost(at) {
  const svg = document.querySelector('#view > .v2f-events svg.v2f-ev-svg');
  if (!svg) return;
  let g = svg.querySelector('.v2f-ev-ghost');
  if (!at) { g?.remove(); return; }
  if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'v2f-ev-ghost'); svg.append(g); }
  const t = tr('雙擊新增 · ', 'Double-click to add · ') + gtMD(at.day);
  const col = safeCssColor(at.color, '#4F6175');
  g.innerHTML = `<path d="M${at.x} ${at.y - 8}L${at.x + 8} ${at.y}L${at.x} ${at.y + 8}L${at.x - 8} ${at.y}Z" fill="${col}" fill-opacity=".35" stroke="${col}" stroke-dasharray="2 2"/>`
    + `<text x="${at.x + 12}" y="${at.y + 4}" font-size="12" fill="#33414F" stroke="#ffffff" stroke-width="4" paint-order="stroke">${gtEsc(t)}</text>`;
}
document.addEventListener('pointermove', e => {
  if (!evOn()) return;
  if (EVE.drag) { evDragMove(e); return; }
  const row = e.target.closest?.('#view > .v2f-events .v2f-ev-row');
  evGhost(row ? evAt(e) : null);
}, true);
// a double-click, counted from two presses (the browser does not send dblclick here: the page around the chart is
// redrawn between the clicks)
let evLastPress = null;
const evSecondPress = e => { const t = performance.now(), p = evLastPress; evLastPress = { t, x: e.clientX, y: e.clientY }; if (!p || t - p.t > 450 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) return false; evLastPress = null; return true; };
function evAddAt(date, row) {
  const id = kdAdd({ title: tr('新關鍵日期', 'New key date'), date, cat: kdCats()[0].id, ...evRowPatch(row) });
  if (id) kdSelect(id, true);
}
function evRowPress(e) {
  if (!evSecondPress(e)) return;
  const at = evAt(e);
  if (!at?.inside) return;
  e.preventDefault();
  evGhost(null);
  evAddAt(kdIso(at.day), at.row);
}
function evCellPress(e, cell) {
  if (!evSecondPress(e) || e.target.closest('.v2f-ev-chip')) return;
  e.preventDefault();
  const m = cell.dataset.month, t = kdIso(gtToday());
  evAddAt(t.startsWith(m) ? t : m + '-01', cell.dataset.row);
}
// drag a ◆ on the 時間刻度 chart: along the days, and up or down to another row
document.addEventListener('pointerdown', e => {
  if (!evOn() || e.button !== 0) return;
  if (e.target.closest?.('#view > .v2f-events .v2f-ev-row')) { evRowPress(e); return; }
  const cell = e.target.closest?.('#view > .v2f-events .v2f-ev-cell');
  if (cell) { evCellPress(e, cell); return; }
  const el = e.target.closest?.('#view > .v2f-events svg .v2f-ev-kd'), k = el && kdFind(el.dataset.kd);
  if (!k) return;
  const from = evRowOfKd(k), row0 = EV.geo?.rows.find(r => r.key === from);
  EVE.drag = { id: k.id, els: [...document.querySelectorAll(`#view > .v2f-events svg .v2f-ev-kd[data-kd="${CSS.escape(k.id)}"]`)], from: { date: k.date, row: from }, y0row: row0 ? row0.y : 0, x0: e.clientX, y0: e.clientY, d0: gtDay(k.date), to: null, moved: false };
  evGhost(null);
}, true);
function evDragMove(e) {
  const d = EVE.drag, g = EV.geo;
  if (!d || !g) return;
  if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 4) return;
  d.moved = true;
  document.documentElement.dataset.v2fEvDrag = '1';
  const at = evAt(e), day = Math.round(g.inv(g.X(d.d0) + (e.clientX - d.x0))), row = at ? at.row : d.from.row;
  d.to = { date: kdIso(day), row };
  for (const el of d.els) { el.setAttribute('transform', `translate(${g.X(day) - g.X(d.d0)},${(at ? at.rowY : d.y0row) - d.y0row})`); el.classList.add('dragging'); }
  const dif = day - d.d0, where = row !== d.from.row ? ' · ' + tr('移到「' + evRowName(row) + '」', 'to "' + evRowName(row) + '"') : '';
  kdTip(gtMD(d.d0) + ' → ' + gtMD(day) + (dif ? tr(dif > 0 ? ' · 延後 ' + dif + ' 天' : ' · 提前 ' + -dif + ' 天', dif > 0 ? ' · ' + dif + ' days later' : ' · ' + -dif + ' days earlier') : '') + where, e.clientX, e.clientY);
}
function evDragEnd(keep) {
  const d = EVE.drag;
  if (!d) return;
  EVE.drag = null;
  delete document.documentElement.dataset.v2fEvDrag;
  kdTip(null);
  for (const el of d.els) { el.removeAttribute('transform'); el.classList.remove('dragging'); }
  if (!d.moved) return;
  // the click that ends a drag selects the date; nothing else to undo when it went nowhere
  if (keep && d.to && (d.to.date !== d.from.date || d.to.row !== d.from.row)) { kdUpdate(d.id, { date: d.to.date, ...(d.to.row !== d.from.row ? evRowPatch(d.to.row) : {}) }); kdSelect(d.id); }
}
document.addEventListener('pointerup', e => { if (EVE.drag) evDragEnd(true); }, true);
document.addEventListener('pointercancel', () => evDragEnd(false), true);
// keys: Esc cancels a drag; with a key date selected, ← → a day (Shift: a week), ↑ ↓ the row above or below
window.addEventListener('keydown', e => {
  if (!evOn()) return;
  if (EVE.drag) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); evDragEnd(false); } return; }
  if (!KDE.sel || e.ctrlKey || e.metaKey || e.altKey || editingText(e) || widgetKeys(e) || document.querySelector('dialog[open]')) return;   // SQ11: not on a focused radio group
  const k = kdFind(KDE.sel);
  if (!k) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault(); e.stopImmediatePropagation();
    kdUpdate(k.id, { date: kdIso(gtDay(k.date) + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 7 : 1)) });
    evShow(k);
  } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && EV.mode !== 'list') {
    e.preventDefault(); e.stopImmediatePropagation();
    const keys = evRowKeys(), i = keys.indexOf(evRowOfKd(k)), j = i + (e.key === 'ArrowUp' ? -1 : 1);
    if (i >= 0 && j >= 0 && j < keys.length) kdUpdate(k.id, evRowPatch(keys[j]));
  }
}, true);
// the inspector: the event overview in place of the task overview
function evOverview() {
  const insp = document.getElementById('inspector');
  if (!insp) return;
  let ov = insp.querySelector(':scope > .v2f-ev-ov');
  if (!evOn()) { ov?.remove(); return; }
  const all = kdList(), t = gtToday(), cats = kdCats();
  const n = s => all.filter(k => k.status === s).length, late = all.filter(k => k.status !== 'done' && gtDay(k.date) < t);
  const soon = all.filter(k => k.status !== 'done' && gtDay(k.date) >= t && gtDay(k.date) - t <= KD_SOON).sort((a, b) => a.date.localeCompare(b.date));
  const sig = JSON.stringify([all, cats, kdProjs(), [...KD_HIDDEN], t, tr('zh', 'en'), currentDesign()?.name]);
  // the rest of the inspector is hidden here, so its place does not matter: it never moves the key-date panel (59g),
  // which keeps itself first (moving a focused field would blur it)
  if (ov && ov.dataset.sig === sig) return;
  ov?.remove();
  ov = document.createElement('div'); ov.className = 'v2f-ev-ov'; ov.dataset.sig = sig;
  const left = k => { const d = gtDay(k.date) - t; return d === 0 ? tr('今天', 'today') : tr('剩 ' + d + ' 天', d + ' days left'); };
  ov.innerHTML = `<div class="v2f-ev-ovhead"><span>${tr('事件時程', 'Event schedule')}</span><strong>${gtEsc(currentDesign()?.name || '')}</strong></div>`
    + `<p class="v2f-ev-count"><b>${all.length}</b> ${tr('個關鍵日期', all.length === 1 ? 'key date' : 'key dates')}<span>${tr('未到 ', 'Upcoming ')}${n('todo')} · ${tr('已延期 ', 'Moved ')}${n('moved')} · ${tr('已完成 ', 'Done ')}${n('done')}</span>${late.length ? `<em>${tr(late.length + ' 個已過日期還沒完成', late.length + ' past and not done')}</em>` : ''}</p>`
    + `<p class="af15-sub">${tr('未來 14 天', 'Next 14 days')} · ${soon.length}</p>`
    + (soon.length ? `<div class="af16-list">${soon.map(k => `<button type="button" data-kd="${gtEsc(k.id)}"><span><b style="color:${safeCssColor(kdCat(k).color)}">◆</b> ${gtEsc(k.title || tr('（未命名）', '(untitled)'))}</span><small>${escHtml(String(k.date || '').replace(/-/g, '/'))} · ${escHtml(left(k))} · ${gtEsc(kdCat(k).name)}</small></button>`).join('')}</div>` : `<p class="v2f-kd-none">${tr('未來兩週沒有關鍵日期。', 'No key dates in the next two weeks.')}</p>`)
    + `<p class="af15-sub">${tr('類別', 'Categories')}</p><ul class="v2f-ev-cats">${cats.map(c => { const cnt = all.filter(k => kdCat(k).id === c.id).length, hid = KD_HIDDEN.has(c.id); return `<li><i style="background:${safeCssColor(c.color)}"></i><span>${gtEsc(c.name)}</span><small>${cnt}</small><button type="button" data-evcat="${gtEsc(c.id)}" aria-pressed="${!hid}" title="${hid ? tr('在圖上顯示', 'Show on the chart') : tr('在圖上隱藏', 'Hide on the chart')}">${hid ? tr('已隱藏', 'Hidden') : tr('顯示中', 'Shown')}</button></li>`; }).join('')}</ul>`
    + `<button type="button" class="v2f-ev-catbtn" data-act="cats" aria-haspopup="dialog">${tr('管理類別（新增、改名、改色）', 'Manage categories (add, rename, recolour)')}</button>`
    // KD11: the projects, in their order
    + `<p class="af15-sub">${tr('案子', 'Projects')} · ${kdProjs().length}</p>` + (kdProjs().length ? `<ul class="v2f-ev-cats">${kdProjs().map(p => `<li><i style="background:#4F6175"></i><span>${gtEsc(p.name)}${p.sub ? `<em>${gtEsc(p.sub)}</em>` : ''}</span><small>${kdProjUsed(p.id)}</small><b></b></li>`).join('')}</ul>` : `<p class="v2f-kd-none">${tr('還沒有案子：事件都列在「未分案」。', 'No projects yet: every date is under "No project".')}</p>`)
    + `<button type="button" class="v2f-ev-catbtn" data-act="projs" aria-haspopup="dialog">${tr('管理案子（新增、改名、排序）', 'Manage projects (add, rename, order)')}</button>`
    + `<p class="af15-sub">${tr('編輯方式', 'Editing')}</p><ul class="v2f-ev-help">`
    + `<li><kbd>${tr('雙擊', 'Double-click')}</kbd>${tr('在一列上：該日、該案子（或類別）新增；月份格中在該月新增', 'a row: adds a date on that day, in that project (or category); in the Months view, in that month')}</li>`
    + `<li><kbd>${tr('拖曳 ◆', 'Drag ◆')}</kbd>${tr('左右改日期，上下換到別的列；Esc 取消', 'sideways for the day, up or down for another row; Esc cancels')}</li>`
    + `<li><kbd>← →</kbd>${tr('前後一天（Shift：一週）', 'a day (Shift: a week)')}</li><li><kbd>↑ ↓</kbd>${tr('換到上、下一列', 'the row above or below')}</li>`
    + `<li><kbd>Delete</kbd>${tr('刪除選取的關鍵日期', 'delete the selected key date')}</li><li><kbd>K</kbd>${tr('新增關鍵日期', 'add a key date')}</li></ul>`;
  insp.append(ov);
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('#inspector .v2f-ev-ov [data-evcat], #inspector .v2f-ev-ov [data-kd]');
  if (!b) return;
  e.stopPropagation();
  if (b.dataset.kd) { kdSelect(b.dataset.kd); return; }
  const id = b.dataset.evcat; if (KD_HIDDEN.has(id)) KD_HIDDEN.delete(id); else KD_HIDDEN.add(id); render();
}, true);
{
  let q = 0;
  const run = () => {
    q = 0;
    const on = evOn();
    // a task or text selected in the other views is let go here
    if (on && typeof selection !== 'undefined' && selection) select(null);
    evOverview();
  };
  const ours = m => [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && n.classList?.contains('v2f-ev-ov'));
  onBodyChange(ms => { if (ms.every(ours)) return; if (!q) q = requestAnimationFrame(run); });
  document.addEventListener('af-schedule-view', () => { if (!q) q = requestAnimationFrame(run); });
  run();
  const css = document.createElement('style');
  css.textContent = `.v2f-ev-ov{display:none}
html[data-af-events] #inspector:not(.v2f-kd-mode)>:not(.v2f-ev-ov){display:none!important}
html[data-af-events] #inspector:not(.v2f-kd-mode)>.v2f-ev-ov{display:flex;flex-direction:column}
html[data-af-events] .v2f-kd-panel .v2f-kd-f:has([name="kdScope"]),html[data-af-events] .v2f-kd-panel .v2f-kd-f:has(.v2f-kd-hits){display:none!important}
html[data-af-events] .layout>aside>.inspector-tabs,html[data-af-events] #scheduleAppearanceRegion,html[data-af-events] #af2-insp .af2-insp-hint,
html[data-af-events] #nodeList>:not(.v2f-kd-navpart),html[data-af-events] .navigator .navsection:has(#nodeCount){display:none!important}
.v2f-ev-ovhead span{display:block;font-size:12px;color:#4F6175}.v2f-ev-ovhead strong{display:block;font-size:15px;color:#14202C;margin-top:2px}
.v2f-ev-count{margin:12px 0 0;font-size:13px;color:#33414F;line-height:1.6}.v2f-ev-count b{font-size:24px;font-weight:700;color:#14202C;margin-right:4px;font-variant-numeric:tabular-nums}
.v2f-ev-count span{display:block;font-size:12px;color:#4F6175}.v2f-ev-count em{display:block;font-style:normal;font-size:12px;font-weight:600;color:#B4362B}
.v2f-ev-cats{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.v2f-ev-cats em{display:block;font-style:normal;font-size:12px;color:#607386}
.v2f-ev-cats li{display:grid;grid-template-columns:10px minmax(0,1fr) auto auto;align-items:center;gap:8px;min-height:32px;border-bottom:1px solid #EEF1F5}
.v2f-ev-cats i{width:10px;height:10px;border-radius:2px}.v2f-ev-cats span{font-size:13px;color:#14202C;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.v2f-ev-cats small{font-size:12px;color:#4F6175;font-variant-numeric:tabular-nums}
.v2f-ev-cats button{width:auto!important;min-height:0!important;height:24px!important;margin:0!important;padding:0 8px!important;border:1px solid #DCE3EC!important;border-radius:999px!important;background:#fff!important;font:500 12px var(--af-ui)!important;color:#33414F!important;cursor:pointer}
.v2f-ev-cats button[aria-pressed=false]{color:#607386!important;border-style:dashed!important}
.v2f-ev-catbtn{margin:8px 0 0!important;width:100%!important;min-height:32px!important;border:1px dashed #9FB3C8!important;border-radius:7px!important;background:#fff!important;color:#2B5C8A!important;font:600 12px var(--af-ui)!important;cursor:pointer}
.v2f-ev-help{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.v2f-ev-help li{display:grid;grid-template-columns:72px minmax(0,1fr);gap:8px;align-items:baseline;font-size:12px;line-height:1.5;color:#33414F}
.v2f-ev-help kbd{justify-self:start;padding:1px 6px;border:1px solid #DCE3EC;border-radius:5px;background:#F7F9FB;font:600 11px var(--af-ui);color:#14202C;white-space:nowrap}
.v2f-ev-svg .v2f-ev-kd.dragging{cursor:grabbing;opacity:.85}.v2f-ev-svg .v2f-ev-ghost{pointer-events:none}`;
  document.head.append(css);
}
window.afEventsEdit = { at: evAt, geo: () => EV.geo && { ...EV.geo } };
