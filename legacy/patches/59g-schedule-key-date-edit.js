/**
 * @patch KD2
 * @title 關鍵日期的編輯：工具列「新增關鍵日期」、快速鍵 K、在甘特日期列雙擊新增；點選標記開啟專屬屬性（名稱、日期 ±1 天、類別、狀態、範圍、刪除）；在時間軸與甘特拖曳 ◆ 改日期（即時提示、Esc 取消、一次一個復原步驟）；Del 刪除、Esc 取消選取
 * @layer shell
 * @anchor editor .af2-cmdbar [data-cmd="text"]
 * @anchor editor #af2-insp .af2-insp-head
 * @anchor editor .af2-toasts
 */
/* KD2 (使用者 2026-12-10; proposal docs/demo/schedule-key-dates.html). KD1 (59f) keeps and draws key dates; this puts
 * them in the user's hands, the way tasks are: 「新增關鍵日期」 on the toolbar after 新增文字, the K key (next to A for
 * 接續 and B for 分支), or a double-click on the Gantt chart's date header (the day under the pointer). A new key date
 * takes the selected task's end date, else today, and is selected with its name ready to type.
 * A key date is not an engine selection (those are tasks and links), so this keeps its own (KDE.sel): pressing a marker
 * selects it and clears the task selection; selecting a task clears it. While one is selected the properties panel
 * shows its editor instead of the overview — 名稱, 日期 with −1 / +1 day, 類別 (the category chips), 狀態, 範圍 (the
 * whole schedule, or one work stream), 刪除. Each change is one undo step (afKeyDates.update).
 * Dragging a ◆ in the Gantt chart moves the date; a hint says from → to and by how many days; Esc puts it back; the
 * drop is one undo step. KD9: the timeline shows no key dates, so 新增關鍵日期 and K are left out there. */
const KDE = { sel: null, drag: null };
const kdIso = d => new Date(d * 864e5).toISOString().slice(0, 10);
const kdFind = id => (model.keyDates || []).find(k => k.id === id) || null;
function kdDefaultDate() {
  const n = selection?.type === 'node' ? model.nodes.find(x => x.id === selection.id) : null, sp = n && gtSpan(n);
  return sp ? kdIso(sp[1]) : kdIso(gtToday());
}
function kdNew(date) {
  const id = kdAdd({ title: tr('新關鍵日期', 'New key date'), date: date || kdDefaultDate() });
  if (!id) return null;
  kdSelect(id, true);
  return id;
}
function kdSelect(id, focusName = false) {
  KDE.sel = id && kdFind(id) ? id : null;
  if (KDE.sel && selection) select(null);
  kdPanel();
  kdMarkSel();
  if (KDE.sel && focusName) requestAnimationFrame(() => { const i = document.querySelector('#inspector .v2f-kd-panel input[name="kdTitle"]'); if (i) { i.focus(); i.select(); } });
}
function kdMarkSel() {
  for (const el of document.querySelectorAll('.v2f-gt-kd, .v2f-gt-kdlab, .v2f-ev-kd, .v2f-ev-list tr[data-kd]')) el.classList.toggle('sel', el.dataset.kd === KDE.sel);
}
// the properties panel of the selected key date, in place of the overview
function kdPanel() {
  const insp = document.getElementById('inspector');
  if (!insp) return;
  const k = KDE.sel && !selection && isSchedule() ? kdFind(KDE.sel) : null;
  insp.classList.toggle('v2f-kd-mode', !!k);
  kdHead(k);
  let p = insp.querySelector(':scope > .v2f-kd-panel');
  if (!k) { p?.remove(); return; }
  const sig = JSON.stringify(k) + JSON.stringify(kdCats()) + JSON.stringify(kdProjs()) + model.nodes.length;
  if (p && p.dataset.sig === sig) { if (insp.firstElementChild !== p) insp.prepend(p); return; }
  p?.remove();
  p = document.createElement('div');
  p.className = 'v2f-kd-panel'; p.dataset.sig = sig;
  const lanes = [...new Set(model.nodes.map(n => n.graphLane || 0))].sort((a, b) => a - b).map(l => model.nodes.filter(n => (n.graphLane || 0) === l).sort((a, b) => (a.graphDepth || 0) - (b.graphDepth || 0))[0]).filter(Boolean);
  const days = gtDay(k.date) - gtToday(), left = days === 0 ? tr('今天', 'today') : days > 0 ? tr('剩 ' + days + ' 天', days + ' days left') : tr('已過 ' + -days + ' 天', days * -1 + ' days ago');
  const seg = (name, cur, opts) => `<div class="v2f-kd-seg" role="radiogroup" aria-label="${gtEsc(name)}">${opts.map(([v, t]) => `<button type="button" role="radio" data-v="${gtEsc(v)}" aria-checked="${cur === v}">${gtEsc(t)}</button>`).join('')}</div>`;
  p.innerHTML = `<div class="v2f-kd-head"><div><span>${tr('關鍵日期', 'Key date')}</span><strong>${gtEsc(k.title || tr('（未命名）', '(untitled)'))}</strong></div><button type="button" class="v2f-kd-x" data-act="close" aria-label="${tr('取消選取', 'Deselect')}">✕</button></div>`
    + `<label class="v2f-kd-f"><span>${tr('名稱', 'Name')}</span><input name="kdTitle" maxlength="60" value="${gtEsc(k.title)}"></label>`
    + `<div class="v2f-kd-f"><span>${tr('日期', 'Date')}</span><div class="v2f-kd-date"><button type="button" data-act="prev" aria-label="${tr('提前一天', 'One day earlier')}">−1</button><input type="date" name="kdDate" aria-label="${tr('日期', 'Date')}" value="${k.date}"><button type="button" data-act="next" aria-label="${tr('延後一天', 'One day later')}">+1</button></div><small>${gtEsc(left)}</small></div>`
    + `<div class="v2f-kd-f"><span>${tr('類別', 'Category')}</span><div class="v2f-kd-cats" role="radiogroup" aria-label="${tr('類別', 'Category')}">${kdCats().map(c => `<button type="button" role="radio" data-cat="${gtEsc(c.id)}" aria-checked="${kdCat(k).id === c.id}"><i style="background:${gtEsc(c.color)}"></i>${gtEsc(c.name)}</button>`).join('')}<button type="button" class="v2f-kd-catadd" data-act="cats" aria-haspopup="dialog">${tr('＋ 新增／編輯類別', '+ Add or edit categories')}</button></div></div>`
    // KD10: the project (案子) it belongs to
    + `<div class="v2f-kd-f"><span>${tr('案子', 'Project')}</span><div class="v2f-kd-projrow"><select name="kdProj" aria-label="${tr('案子', 'Project')}"><option value=""${k.proj ? '' : ' selected'}>${tr('未分案', 'No project')}</option>${kdProjs().map(p => `<option value="${gtEsc(p.id)}"${k.proj === p.id ? ' selected' : ''}>${gtEsc(p.name)}</option>`).join('')}</select><button type="button" class="v2f-kd-catadd" data-act="projs" aria-haspopup="dialog">${tr('管理案子', 'Projects…')}</button></div></div>`
    + `<div class="v2f-kd-f"><span>${tr('狀態', 'Status')}</span>${seg(tr('狀態', 'Status'), k.status, kdStatusOptions())}</div>`
    + `<label class="v2f-kd-f"><span>${tr('範圍', 'Applies to')}</span><select name="kdScope"><option value="all"${k.scope === 'all' ? ' selected' : ''}>${tr('整張時程', 'The whole schedule')}</option>${lanes.map(h => { const s = window.afStreamOf?.(h); return `<option value="${gtEsc(h.id)}"${k.scope === h.id ? ' selected' : ''}>${gtEsc(tr('只在工作流：', 'Only the work stream: ') + (s?.name || s?.auto || h.title))}</option>`; }).join('')}</select></label>`
    + `<div class="v2f-kd-extra"></div>`
    + `<button type="button" class="v2f-kd-del" data-act="delete">${tr('刪除關鍵日期', 'Delete key date')}</button>`;
  insp.prepend(p);
  kdPanelExtra(p, k);
}
/* SQ28 (schedule audit 2026-12-13): with a key date selected the panel header still said 「未選取」 and offered the
   屬性｜外觀 tabs (the key date is not the engine selection the header follows). The header now names the key date, the
   tabs and the appearance section are hidden, and the 屬性 tab is the one shown. The shell renders the header, so the
   name is a sibling it does not manage, and its own title is only hidden. */
function kdHead(k) {
  const head = document.querySelector('#af2-insp .af2-insp-head');
  document.getElementById('inspector')?.closest('aside')?.classList.toggle('v2f-kd-aside', !!k);
  if (!head) return;
  let t = head.querySelector(':scope > .v2f-kd-ttl');
  if (!k) { t?.remove(); head.classList.remove('v2f-kd-headmode'); return; }
  if (!t) {
    t = document.createElement('div'); t.className = 'af2-insp-title v2f-kd-ttl';
    t.innerHTML = '<span class="af2-insp-kind"></span><strong class="af2-insp-name"></strong>';
    head.insertBefore(t, head.querySelector(':scope > button'));
  }
  const kind = tr('關鍵日期', 'Key date'), name = k.title || tr('（未命名）', '(untitled)'), [a, b] = t.children;
  if (a.textContent !== kind) a.textContent = kind;
  if (b.textContent !== name) { b.textContent = name; b.title = name; }
  head.classList.add('v2f-kd-headmode');
  const tab = document.getElementById('studio-tab-properties');
  if (tab && tab.getAttribute('aria-selected') === 'false') tab.click();
}
/* SQ32 (schedule audit 2026-12-13): deleting a task shows the shell notice with 「復原」; deleting a key date only wrote the
   status line. The shell makes its notice from a change in the number of tasks or links, so a key date gets the same
   notice here, in the shell's list and with its look: 「復原」 presses Undo, it closes after 6 s like the shell's, and an
   undo or redo closes it (39h, as for the shell's). */
function kdDeleted(title) {
  const name = title || tr('（未命名）', '(untitled)');
  notify(tr('已刪除關鍵日期「' + name + '」；可復原。', 'Deleted the key date "' + name + '"; you can undo.'));
  const box = document.querySelector('.af2-toasts');
  if (!box) return;
  box.querySelector(':scope > .v2f-toast')?.remove();
  const t = document.createElement('div');
  t.className = 'af2-toast v2f-toast'; t.dataset.tone = 'info'; t.dataset.state = 'open';
  t.innerHTML = `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" height="1em" width="1em"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path></svg><span></span><button type="button" class="af2-toast-action">${tr('復原', 'Undo')}</button><button type="button" class="af2-toast-close" aria-label="${tr('關閉通知', 'Dismiss')}"><svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" height="1em" width="1em"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg></button>`;
  t.querySelector('span').textContent = tr('已刪除 1 個關鍵日期', 'Deleted 1 key date');
  const close = () => { clearTimeout(timer); t.dataset.state = 'closed'; setTimeout(() => t.remove(), 180); };
  const timer = setTimeout(close, 6000);
  t.querySelector('.af2-toast-action').onclick = () => { document.getElementById('undo')?.click(); close(); };
  t.querySelector('.af2-toast-close').onclick = close;
  box.append(t);
}
// statuses (KD5 adds 已延期) and anything else that sits under 範圍 (KD3, KD5)
function kdStatusOptions() { return [['todo', tr('未到', 'Upcoming')], ['moved', tr('已延期', 'Moved')], ['done', tr('已完成', 'Done')]]; }
function kdPanelExtra(p, k) { p.querySelector('.v2f-kd-extra').innerHTML = kdWasHtml(k) + kdHitsHtml(k); }   // KD5 (59j): where a moved date was; KD3 (59h): the tasks that run across it
document.addEventListener('click', e => {
  const p = e.target.closest?.('#inspector .v2f-kd-panel');
  if (!p || !KDE.sel) return;
  const k = kdFind(KDE.sel), act = e.target.closest('[data-act]')?.dataset.act;
  if (!k) return;
  if (act === 'close') kdSelect(null);
  else if (act === 'delete') { const t = k.title; kdRemove(k.id); kdSelect(null); kdDeleted(t); }
  else if (act === 'prev' || act === 'next') kdUpdate(k.id, { date: kdIso(gtDay(k.date) + (act === 'prev' ? -1 : 1)) });
  else if (e.target.closest('[data-cat]')) kdUpdate(k.id, { cat: e.target.closest('[data-cat]').dataset.cat });
  else if (e.target.closest('.v2f-kd-seg [data-v]')) kdSetStatus(k, e.target.closest('[data-v]').dataset.v);
});
// KD5: 已延期 remembers the date it had (once: moving it again keeps the first one); 未到 forgets it; 已完成 keeps it
function kdSetStatus(k, v) { kdUpdate(k.id, { status: v, was: v === 'moved' ? k.was || k.date : v === 'todo' ? null : k.was }); }
document.addEventListener('change', e => {
  const p = e.target.closest?.('#inspector .v2f-kd-panel'), k = p && kdFind(KDE.sel);
  if (!k) return;
  if (e.target.name === 'kdTitle') { const v = e.target.value.trim(); if (v !== k.title) kdUpdate(k.id, { title: v }); }
  else if (e.target.name === 'kdDate' && scheduleDay(e.target.value) !== null && e.target.value !== k.date) kdUpdate(k.id, { date: e.target.value });
  else if (e.target.name === 'kdScope') kdUpdate(k.id, { scope: e.target.value });
  else if (e.target.name === 'kdProj' && e.target.value !== (k.proj || '')) kdUpdate(k.id, { proj: e.target.value });
});
// add: toolbar, K, double-click on the Gantt date header
function kdToolbar() {
  const text = document.querySelector('.af2-cmdbar .af2-tool[data-cmd="text"]');
  let b = document.querySelector('.af2-cmdbar .v2f-kd-add');
  if (text && !b) {
    b = document.createElement('button'); b.type = 'button'; b.className = 'af2-tool v2f-kd-add';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l5 5-5 5-5-5z"/><path d="M12 13v8" stroke-dasharray="2 2"/></svg><span class="lbl"></span>';
    b.addEventListener('click', () => kdNew());
    text.after(b);
  }
  if (!b) return;
  // KD9: not in the timeline view, which no longer shows key dates
  const sched = typeof isSchedule === 'function' && isSchedule() && !document.querySelector('#startScreen:not([hidden])') && window.afScheduleView?.() !== 'timeline';
  if (b.hidden !== !sched) b.hidden = !sched;
  const label = tr('新增關鍵日期', 'Add key date'), tip = tr('新增關鍵日期（K）：客戶 Gate、生產、出貨、正式驗證…', 'Add a key date (K): a customer gate, production, a shipment, a qualification…');
  const sp = b.querySelector('.lbl'); if (sp.textContent !== label) sp.textContent = label;
  if (b.dataset.tip !== tip) b.dataset.tip = tip;
}
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || editingText(e) || !(typeof isSchedule === 'function' && isSchedule())) return;
  if (document.querySelector('[role=dialog]:not([hidden]), dialog[open]') || document.querySelector('#startScreen:not([hidden])')) return;
  if (document.documentElement.dataset.v2fEvDrag) return;   // KD8: a drag on the event chart takes its own keys (59l)
  if (KDE.drag) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); kdDragEnd(false); } return; }
  if ((e.key === 'k' || e.key === 'K') && window.afScheduleView?.() !== 'timeline') { e.preventDefault(); e.stopImmediatePropagation(); kdNew(); return; }
  // SQ16: the event view has no tasks to add to; A added one there that could not be seen. It adds a key date, like K
  if ((e.key === 'a' || e.key === 'A') && window.afScheduleView?.() === 'events') { e.preventDefault(); e.stopImmediatePropagation(); kdNew(); return; }
  if (!KDE.sel) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); kdSelect(null); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); const k = kdFind(KDE.sel); if (k) { kdRemove(k.id); kdSelect(null); kdDeleted(k.title); } }
}, true);
// a double-click on the Gantt date header, counted from two presses: the chart may redraw between them (a click
// elsewhere ends a key-date selection), and the browser does not send dblclick when the element under it changed
let kdLastHead = null;
window.addEventListener('pointerdown', e => {
  const head = e.button === 0 && e.target.closest?.('#view > .v2f-gantt .v2f-gt-head');
  if (!head || !GT.geo?.inv) { kdLastHead = null; return; }
  const now = performance.now(), prev = kdLastHead;
  kdLastHead = { t: now, x: e.clientX, y: e.clientY };
  if (!prev || now - prev.t > 450 || Math.abs(prev.x - e.clientX) > 6 || Math.abs(prev.y - e.clientY) > 6) return;
  kdLastHead = null;
  e.preventDefault(); e.stopPropagation();
  const r = head.querySelector('svg').getBoundingClientRect();
  kdNew(kdIso(Math.round(GT.geo.inv(e.clientX - r.left))));
}, true);
// drag a marker in the Gantt chart; a press without a move selects it (KD9: the timeline has no markers)
function kdTip(text, x, y) {
  let t = document.querySelector('.v2f-kd-tip');
  if (!text) { t?.remove(); return; }
  if (!t) { t = document.createElement('div'); t.className = 'v2f-kd-tip'; document.body.append(t); }
  t.textContent = text; t.style.left = x + 12 + 'px'; t.style.top = y - 34 + 'px';
}
window.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const el = e.target.closest?.('#view > .v2f-gantt .v2f-gt-kd, #view > .v2f-gantt .v2f-gt-kdlab');
  if (!el) { if (KDE.sel && !e.target.closest?.('#inspector, .af2-cmdbar, .v2f-kd-tip, .v2f-ev-bar, .v2f-events [data-kd], #v2fKdCats, #v2fKdProjs')) kdSelect(null); return; }
  const k = kdFind(el.dataset.kd);
  if (!k) return;
  e.preventDefault(); e.stopImmediatePropagation();
  KDE.drag = { id: k.id, from: k.date, x0: e.clientX, moved: false };
  kdSelect(k.id);
}, true);
window.addEventListener('pointermove', e => {
  const d = KDE.drag;
  if (!d) return;
  if (!d.moved && Math.abs(e.clientX - d.x0) < 4) return;
  d.moved = true;
  let day = null;
  const svg = document.querySelector('#view > .v2f-gantt .v2f-gt-body svg'); if (svg && GT.geo?.inv) day = Math.round(GT.geo.inv(e.clientX - svg.getBoundingClientRect().left));
  const k = kdFind(d.id);
  if (!k || day === null) return;
  const iso = kdIso(day);
  if (iso !== k.date) { k.date = iso; gtDraw(); kdMarkSel(); }
  const diff = day - gtDay(d.from);
  kdTip(d.from.slice(5).replace('-', '/') + ' → ' + iso.slice(5).replace('-', '/') + (diff ? tr(' · ' + (diff > 0 ? '延後 ' : '提前 ') + Math.abs(diff) + ' 天', ' · ' + Math.abs(diff) + (diff > 0 ? ' days later' : ' days earlier')) : ''), e.clientX, e.clientY);
}, true);
function kdDragEnd(keep) {
  const d = KDE.drag;
  KDE.drag = null; kdTip(null);
  if (!d) return;
  const k = kdFind(d.id);
  if (!k || !d.moved) return;
  if (!keep) { k.date = d.from; gtDraw(); notify(tr('已取消拖曳。', 'Drag cancelled.')); return; }
  if (k.date === d.from) return;
  render(); commit(); kdPanel(); kdMarkSel();
  notify(tr('「' + k.title + '」改到 ' + k.date.replace(/-/g, '/') + '。', '"' + k.title + '" moved to ' + k.date.replace(/-/g, '/') + '.'));
}
window.addEventListener('pointerup', () => kdDragEnd(true), true);
window.addEventListener('pointercancel', () => kdDragEnd(false), true);
{
  let q = 0;
  const run = () => { q = 0; if (KDE.sel && (selection || !kdFind(KDE.sel) || !isSchedule())) KDE.sel = null; kdToolbar(); kdPanel(); kdMarkSel(); };
  new MutationObserver(ms => { if (ms.every(m => [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && (n.classList?.contains('v2f-kd-panel') || n.classList?.contains('v2f-kd-ttl'))))) return; if (!q) q = requestAnimationFrame(run); }).observe(document.body, { childList: true, subtree: true });
  run();
  const css = document.createElement('style');
  css.textContent = `.af2-cmdbar .v2f-kd-add[hidden]{display:none!important}
#inspector.v2f-kd-mode>:not(.v2f-kd-panel){display:none!important}
.af2-insp-head.v2f-kd-headmode>.af2-insp-title:not(.v2f-kd-ttl){display:none!important}
aside.v2f-kd-aside .inspector-tabs,aside.v2f-kd-aside #scheduleAppearanceRegion{display:none!important}
.v2f-kd-panel{display:flex;flex-direction:column;gap:12px}
.v2f-kd-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.v2f-kd-head span{display:block;font-size:12px;color:#4F6175}.v2f-kd-head strong{display:block;font-size:15px;color:#14202C}
.v2f-kd-x{border:0!important;background:none!important;width:32px!important;height:32px!important;min-height:0!important;padding:0!important;margin:0!important;border-radius:6px!important;color:#4F6175!important;cursor:pointer}.v2f-kd-x:hover{background:#EEF2F6!important}
.v2f-kd-f{display:flex;flex-direction:column;gap:6px;margin:0!important}.v2f-kd-f>span{font:500 12px var(--af-ui);color:var(--af-muted,#607386)}.v2f-kd-f small{font-size:12px;color:#4F6175}
.v2f-kd-date{display:grid;grid-template-columns:40px minmax(0,1fr) 40px;gap:6px}.v2f-kd-date button{min-height:34px!important;margin:0!important;padding:0!important}
.v2f-kd-projrow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:center}.v2f-kd-projrow .v2f-kd-catadd{display:inline-flex!important;width:auto!important;min-height:32px!important;margin:0!important;padding:0 10px!important;border:1px dashed #9FB3C8!important;border-radius:7px!important;background:#fff!important;font:500 12px var(--af-ui)!important;cursor:pointer}
.v2f-kd-cats{display:flex;flex-wrap:wrap;gap:6px}.v2f-kd-cats button{display:inline-flex!important;align-items:center;gap:6px;width:auto!important;min-height:28px!important;margin:0!important;padding:0 10px!important;border:1px solid #DCE3EC!important;border-radius:999px!important;background:#fff!important;font:500 12px var(--af-ui)!important;color:#14202C!important}
.v2f-kd-cats button i{width:9px;height:9px;border-radius:2px}.v2f-kd-cats button[aria-checked=true]{border-color:#14202C!important;font-weight:700!important}
.v2f-kd-seg{display:flex;gap:2px;padding:3px;border-radius:8px;background:#EEF2F6}.v2f-kd-seg button{flex:1;height:28px!important;min-height:0!important;margin:0!important;padding:0 4px!important;border:0!important;border-radius:6px!important;background:transparent!important;color:#405366!important;font:500 12px var(--af-ui)!important}
.v2f-kd-seg button[aria-checked=true]{background:#fff!important;color:#14202C!important;font-weight:600!important;box-shadow:0 1px 2px rgba(20,32,44,.14)}
.v2f-kd-del{margin:4px 0 0!important;width:100%!important;background:transparent!important;border:1px solid #E3C4C0!important;color:#A33A32!important}
#view>.v2f-gantt .v2f-gt-kd.sel path{stroke:#14202C;stroke-width:2.5}
#view>.v2f-gantt :is(.v2f-gt-kd,.v2f-gt-kdlab){cursor:ew-resize}#view>.v2f-gantt .v2f-gt-kdlab.sel text{font-weight:700}
.v2f-kd-tip{position:fixed;z-index:4000;pointer-events:none;background:#14202C;color:#fff;font:500 12px var(--af-ui,system-ui);padding:4px 8px;border-radius:6px;white-space:nowrap}`;
  document.head.append(css);
}
window.afKeyDateEdit = { add: kdNew, select: id => kdSelect(id), selected: () => KDE.sel, ganttX: iso => (GT.geo ? GT.geo.X(gtDay(iso)) : null), ganttDw: () => GT.geo?.dw };
