/**
 * @patch KD3
 * @title 關鍵日期與任務的關係：任務在某個關鍵日期當天仍在進行（越過 Gate）時列入「需注意」、該關鍵日期標籤加紅框、屬性列出受影響的任務（只提醒、不阻擋）；總覽加「關鍵日期」一節（倒數、依類別顯示／隱藏）；左欄清單加「關鍵日期」組
 * @layer shell
 * @anchor editor #inspector
 * @anchor schedule #nodeList .schedule-navitem
 * @anchor schedule #inspector .af16-overview
 */
/* KD3 (使用者 2026-12-10: 任務越過 Gate 只提醒). A key date that applies to the whole schedule (or to a task's work
 * stream) and is still upcoming is a gate: a task that has started but not ended by that day (start < day < end) runs
 * across it. That task is listed in 需注意 with the gate's name and how many days it runs past (engine issues() L3393
 * asks window.afKeyDateIssues, so the timeline cards, the Gantt outline and the overview count it like the other
 * issues); the gate's name gets a red frame (59f); the key-date panel (59g) lists the tasks, each a button to select
 * it. Nothing moves and nothing is blocked (the user chose: 只提醒).
 * The overview gets a 「關鍵日期」 section: a chip per category to show or hide it on screen (the file keeps them all)
 * and the dates in order with 剩 N 天 / 已過 / 已完成; pressing one selects it. The task list on the left ends with a
 * 「關鍵日期」 group, searched like the tasks. */
// SQ13: every card, the overview and the Gantt chart ask for the issues of every task, and each answer went through every
// key date, each of them through every task again, sorting a lane for each (100 tasks and 100 key dates: 2.7-3.8 s per
// edit). Now one pass over the tasks per question (the ids, and the first task of the lane asked about), then the key dates.
function kdIdx(lane) {
  const ids = new Set();
  let head = null;
  for (const x of model.nodes) { ids.add(x.id); if ((x.graphLane || 0) === lane && (!head || (x.graphDepth || 0) < (head.graphDepth || 0))) head = x; }
  return { ids, head };
}
// does task n run across key date k (and is it one of the tasks k applies to)? ix: kdIdx(n's lane)
function kdCrosses(k, n, ix) {
  if (!k || k.status === 'done' || n.afStatus === 'done' || n.timeType !== 'range') return false;   // SQ8: a task that is done is not warned
  const sp = gtSpan(n), d = gtDay(k.date);
  if (!sp || !(sp[0] < d && sp[1] > d)) return false;
  // SQ6: a scope whose task is gone (files from before the hand-over on delete) counts as the whole schedule, as the panel shows it
  return k.scope === 'all' || !ix.ids.has(k.scope) || (ix.head || n).id === k.scope;
}
function kdHits(k) {
  if (!k || k.status === 'done') return [];
  const d = gtDay(k.date), out = [], lanes = new Map(), ix = l => lanes.get(l) || (lanes.set(l, kdIdx(l)), lanes.get(l));
  for (const n of model.nodes) if (kdCrosses(k, n, ix(n.graphLane || 0))) out.push({ n, late: gtSpan(n)[1] - d });
  return out;
}
window.afKeyDateIssues = n => {
  const out = [], sp = n.timeType === 'range' ? gtSpan(n) : null;
  if (!sp) return out;
  const ix = kdIdx(n.graphLane || 0);
  for (const k of kdList()) if (kdCrosses(k, n, ix)) out.push({ kind: 'gate', text: tr('跨過關鍵日期「' + k.title + '」（' + k.date.slice(5).replace('-', '/') + '），結束日晚 ' + (sp[1] - gtDay(k.date)) + ' 天', 'Runs across the key date "' + k.title + '" (' + k.date.slice(5).replace('-', '/') + '), ending ' + (sp[1] - gtDay(k.date)) + ' days later') });
  return out;
};
// the key-date panel (59g): the tasks that run across it
function kdHitsHtml(k) {
  const h = kdHits(k);
  if (!h.length) return '';
  return `<div class="v2f-kd-f"><span>${tr('會受影響的任務', 'Tasks running across it')}</span><div class="v2f-kd-hits">${h.map(x => `<button type="button" data-task="${gtEsc(x.n.id)}">${gtEsc(x.n.title || tr('未命名任務', 'Untitled task'))}<small>${escHtml(tr('結束於 ' + String(x.n.endDate || '').slice(5).replace('-', '/') + '，晚 ' + x.late + ' 天', 'ends ' + String(x.n.endDate || '').slice(5).replace('-', '/') + ', ' + x.late + ' days later'))}</small></button>`).join('')}</div></div>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest?.('#inspector .v2f-kd-hits [data-task]');
  if (t) { kdSelect(null); select({ type: 'node', id: t.dataset.task }); return; }
  const kd = e.target.closest?.('#inspector .v2f-kd-ov [data-kd], #nodeList .v2f-kd-nav');
  if (kd) { e.stopPropagation(); kdSelect(kd.dataset.kd); return; }
  const cat = e.target.closest?.('#inspector .v2f-kd-ov [data-cat]');
  if (cat) { const id = cat.dataset.cat; if (KD_HIDDEN.has(id)) KD_HIDDEN.delete(id); else KD_HIDDEN.add(id); render(); }
}, true);
const kdLeft = k => { const d = gtDay(k.date) - gtToday(); return k.status === 'done' ? tr('已完成', 'done') : d === 0 ? tr('今天', 'today') : d > 0 ? tr('剩 ' + d + ' 天', d + ' days left') : tr('已過 ' + -d + ' 天', -d + ' days ago'); };
// overview: the section, before 需注意
function kdOverview() {
  const ov = document.querySelector('#inspector .af16-overview');
  if (!ov) return;
  // KD9: not in the timeline view, which shows no key dates
  const all = window.afScheduleView?.() === 'timeline' ? [] : kdList(), sig = all.length ? JSON.stringify(all) + [...KD_HIDDEN].join() + gtToday() : '';
  let sec = ov.querySelector('.v2f-kd-ov');
  if (!sig) { sec?.remove(); return; }
  if (sec && sec.dataset.sig === sig) return;
  sec?.remove();
  sec = document.createElement('div');
  sec.className = 'v2f-kd-ov'; sec.dataset.sig = sig;
  const cats = [...new Map(all.map(k => [kdCat(k).id, kdCat(k)])).values()], shown = all.filter(k => !KD_HIDDEN.has(kdCat(k).id)).sort((a, b) => a.date.localeCompare(b.date));
  sec.innerHTML = `<p class="af15-sub">${tr('關鍵日期', 'Key dates')} · ${all.length}</p>`
    + `<div class="v2f-kd-chips" role="group" aria-label="${tr('顯示的類別', 'Categories shown')}">${cats.map(c => `<button type="button" data-cat="${gtEsc(c.id)}" aria-pressed="${!KD_HIDDEN.has(c.id)}"><i style="background:${safeCssColor(c.color)}"></i>${gtEsc(c.name)}</button>`).join('')}<button type="button" class="v2f-kd-catman" data-act="cats" aria-haspopup="dialog">${tr('管理類別', 'Categories…')}</button></div>`
    + `<div class="af16-list">${shown.map(k => `<button type="button" data-kd="${gtEsc(k.id)}" class="${k.status === 'done' ? 'done' : ''}"><span><b style="color:${safeCssColor(kdCat(k).color)}">◆</b> ${gtEsc(k.title || tr('（未命名）', '(untitled)'))}</span><small>${escHtml(String(k.date || '').replace(/-/g, '/'))} · ${escHtml(kdLeft(k))}${kdHits(k).length ? tr(' · ' + kdHits(k).length + ' 個任務越過', ' · ' + kdHits(k).length + ' tasks run across') : ''}</small></button>`).join('')}</div>`;
  const warn = [...ov.querySelectorAll(':scope > .af15-sub')].find(p => /^(需注意|Needs attention)/.test(p.textContent.trim()));
  if (warn) warn.before(sec); else ov.append(sec);
}
// task list: a 關鍵日期 group at the end
function kdNav() {
  const list = document.getElementById('nodeList');
  if (!list || !(typeof isSchedule === 'function' && isSchedule())) return;
  // KD8: in the event view the list is the key dates only, grouped by category (every category, empty ones too)
  const ev = typeof evActive === 'function' && evActive();
  const all = window.afScheduleView?.() === 'timeline' ? [] : kdList().slice().sort((a, b) => a.date.localeCompare(b.date)), sig = all.length || ev ? JSON.stringify(all) + KDE.sel + (ev ? '|ev' + EV.rows + JSON.stringify(kdCats()) + JSON.stringify(kdProjs()) + [...KD_HIDDEN].join() : '') : '';
  const old = [...list.querySelectorAll(':scope > .v2f-kd-navpart')];
  if (old.length && old[0].dataset.sig === sig && list.lastElementChild === old[old.length - 1]) return;
  old.forEach(x => x.remove());
  if (!sig) return;
  const item = k => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'navitem schedule-navitem v2f-kd-nav v2f-kd-navpart' + (KDE.sel === k.id ? ' active' : ''); b.dataset.kd = k.id; b.dataset.sig = sig;
    b.innerHTML = `<span class="schedule-navtitle">${gtEsc(k.title || tr('（未命名）', '(untitled)'))}</span><span class="schedule-navdate"><b style="color:${safeCssColor(kdCat(k).color)}">◆</b> ${escHtml(String(k.date || '').replace(/-/g, '/'))}${k.status === 'done' ? tr(' · 已完成', ' · done') : k.status === 'moved' ? tr(' · 已延期', ' · moved') : ''}</span>`;
    return b;
  };
  const head = (color, text) => { const h = document.createElement('div'); h.className = 'schedule-navgroup v2f-kd-navpart'; h.dataset.sig = sig; h.innerHTML = `<i style="background:${safeCssColor(color)};transform:rotate(45deg) scale(.8)"></i>${gtEsc(text)}`; return h; };
  if (!ev) { list.append(head('#C7832F', tr('關鍵日期', 'Key dates')), ...all.map(item)); return; }
  // KD11: grouped like the event view's rows (projects or categories)
  const parts = [];
  for (const r of evRowsOf()) { const ks = all.filter(k => r.ks.includes(k)); parts.push(head(r.color || '#4F6175', r.name + ' · ' + ks.length), ...ks.map(item)); }
  list.append(...parts);
}
{
  let q = 0;
  const run = () => { q = 0; kdOverview(); kdNav(); };
  const ours = m => [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && (n.classList?.contains('v2f-kd-ov') || n.classList?.contains('v2f-kd-navpart')));
  onBodyChange(ms => { if (ms.every(ours)) return; if (!q) q = requestAnimationFrame(run); });
  // VS17: the first run waits until every patch has run. When the app starts with a schedule already open (a language
  // switch reloads it with the project), run() drew the task list at once and kdNav's `typeof evActive` threw: evActive
  // and EV are consts of 59i, still uninitialised at this point (typeof does not guard a const before its line runs).
  queueMicrotask(run);
  const css = document.createElement('style');
  css.textContent = `#inspector .af16-issue-gate{background:#FDF2E3;color:#7A4B12}
.v2f-kd-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}.v2f-kd-chips button{display:inline-flex!important;align-items:center;gap:6px;width:auto!important;min-height:26px!important;margin:0!important;padding:0 9px!important;border:1px solid #DCE3EC!important;border-radius:999px!important;background:#fff!important;font:500 12px var(--af-ui)!important;color:#14202C!important}
.v2f-kd-chips button i{width:8px;height:8px;border-radius:2px}.v2f-kd-chips button[aria-pressed=false]{color:#607386!important;text-decoration:line-through}.v2f-kd-chips button[aria-pressed=false] i{opacity:.35}
.v2f-kd-hits{display:flex;flex-direction:column;gap:6px}.v2f-kd-hits button{display:flex!important;flex-direction:column;align-items:flex-start!important;width:100%!important;margin:0!important;padding:7px 10px!important;border:1px solid #F0D2CC!important;border-radius:7px!important;background:#FCF3F1!important;color:#14202C!important;font:600 13px var(--af-ui)!important;text-align:left!important}
.v2f-kd-hits small{font:500 12px var(--af-ui);color:#8E2A21}`;
  document.head.append(css);
}
