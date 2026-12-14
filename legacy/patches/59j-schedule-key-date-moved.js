/**
 * @patch KD5
 * @title 關鍵日期延期紀錄：狀態「已延期」保留原日期，原日期畫空心 ◆、箭頭指到新日期（時間軸、甘特、事件與匯出都有，圖例註明）；屬性顯示原日期與延後天數、可改回原日期；總覽加「未來 14 天」（關鍵日期與里程碑）
 * @layer shell
 * @anchor editor #inspector
 * @anchor schedule #inspector .af16-overview
 */
/* KD5 (使用者 2026-12-10: 延期保留原日期). 已延期 is a status of its own (59g): choosing it remembers the date the key
 * date had (was; once, so moving it again keeps the first date); 未到 forgets it, 已完成 keeps it. While was differs
 * from the date, the timeline, the Gantt row and the event view draw a hollow ◆ at the old date and a dashed arrow to the
 * new one (kdMoveSvg, 59f); exports carry them, with 原日期（已延期） in the legend; tooltips, the event list and the
 * CSV say 原 MM/DD. The key-date panel shows the original date and how many days it moved, with 改回原日期.
 * The overview gets 「未來 14 天」 above the milestones: the key dates and milestones still to come in the next two
 * weeks, in date order; pressing one selects it. */
const KD_SOON = 14;
// the panel (59g kdPanelExtra): where a moved date was
function kdWasHtml(k) {
  if (k.status !== 'moved' && kdWas(k) === null) return '';
  const w = kdWas(k);
  if (w === null) return `<div class="v2f-kd-f"><span>${tr('原日期', 'Original date')}</span><small>${k.date.replace(/-/g, '/')} · ${tr('改日期後，這一天會留下空心 ◆', 'change the date and this day keeps a hollow ◆')}</small></div>`;
  const n = gtDay(k.date) - w;
  return `<div class="v2f-kd-f v2f-kd-wasf"><span>${tr('原日期', 'Original date')}</span><div><small>${k.was.replace(/-/g, '/')} · ${n > 0 ? tr('延後 ' + n + ' 天', n + ' days later') : tr('提前 ' + -n + ' 天', -n + ' days earlier')}</small><button type="button" data-act="restore">${tr('改回原日期', 'Back to the original date')}</button></div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('#inspector .v2f-kd-panel [data-act="restore"]'), k = b && kdFind(KDE.sel);
  if (k && kdWas(k) !== null) kdUpdate(k.id, { date: k.was, status: 'todo', was: null });
});
// overview: 未來 14 天, above 里程碑 (or the key dates, or 需注意)
function kdSoonItems() {
  const t = gtToday(), out = [];
  for (const k of window.afScheduleView?.() === 'timeline' ? [] : kdList()) { const d = gtDay(k.date);   // KD9: milestones only in the timeline view
 if (k.status !== 'done' && d >= t && d - t <= KD_SOON) out.push({ d, kd: k.id, t: k.title || tr('（未命名）', '(untitled)'), col: kdCat(k).color, sub: kdCat(k).name + (k.status === 'moved' ? tr(' · 已延期', ' · moved') : '') }); }
  for (const n of model.nodes) { const sp = n.afMilestone && n.afStatus !== 'done' ? gtSpan(n) : null; if (sp && sp[1] >= t && sp[1] - t <= KD_SOON) out.push({ d: sp[1], task: n.id, t: n.title || tr('未命名任務', 'Untitled task'), col: '#14202C', sub: tr('里程碑', 'Milestone') }); }
  return out.sort((a, b) => a.d - b.d || a.t.localeCompare(b.t));
}
function kdSoon() {
  const ov = document.querySelector('#inspector .af16-overview');
  if (!ov) return;
  const has = kdList().length || model.nodes.some(n => n.afMilestone), items = has ? kdSoonItems() : [], t = gtToday();
  const sig = has ? JSON.stringify(items) + t + tr('zh', 'en') : '';
  let sec = ov.querySelector('.v2f-kd-soon');
  const at = [...ov.querySelectorAll(':scope > .af15-sub')].find(p => /^(里程碑|Milestones)/.test(p.textContent.trim())) || ov.querySelector(':scope > .v2f-kd-ov') || [...ov.querySelectorAll(':scope > .af15-sub')].find(p => /^(需注意|Needs attention)/.test(p.textContent.trim()));
  if (!sig) { sec?.remove(); return; }
  if (sec && sec.dataset.sig === sig && (!at || sec.nextElementSibling === at)) return;
  sec?.remove();
  sec = document.createElement('div');
  sec.className = 'v2f-kd-soon'; sec.dataset.sig = sig;
  sec.innerHTML = `<p class="af15-sub">${tr('未來 14 天', 'Next 14 days')} · ${items.length}</p>`
    + (items.length ? `<div class="af16-list">${items.map(i => `<button type="button" ${i.kd ? `data-kd="${gtEsc(i.kd)}"` : `data-task="${gtEsc(i.task)}"`}><span><b style="color:${gtEsc(i.col)}">◆</b> ${gtEsc(i.t)}</span><small>${kdIso(i.d).replace(/-/g, '/')} · ${i.d === t ? tr('今天', 'today') : tr('剩 ' + (i.d - t) + ' 天', i.d - t + ' days left')} · ${gtEsc(i.sub)}</small></button>`).join('')}</div>`
      : `<p class="v2f-kd-none">${(window.afScheduleView?.() === 'timeline' ? tr('未來兩週沒有里程碑。', 'No milestones in the next two weeks.') : tr('未來兩週沒有關鍵日期或里程碑。', 'No key dates or milestones in the next two weeks.'))   /* SQ27: the timeline lists milestones only (KD9) */}</p>`);
  if (at) at.before(sec); else ov.append(sec);
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('#inspector .v2f-kd-soon [data-kd], #inspector .v2f-kd-soon [data-task]');
  if (!b) return;
  e.stopPropagation();
  if (b.dataset.kd) kdSelect(b.dataset.kd); else { kdSelect(null); select({ type: 'node', id: b.dataset.task }); }
}, true);
{
  let q = 0;
  const ours = m => [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && n.classList?.contains('v2f-kd-soon'));
  new MutationObserver(ms => { if (ms.every(ours)) return; if (!q) q = requestAnimationFrame(() => { q = 0; kdSoon(); }); }).observe(document.body, { childList: true, subtree: true });
  kdSoon();
  const css = document.createElement('style');
  css.textContent = `.v2f-kd-none{margin:0 0 8px;font-size:12px;color:#607386}
.v2f-kd-wasf>div{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.v2f-kd-wasf button{width:auto!important;min-height:28px!important;margin:0!important;padding:0 10px!important;border:1px solid #DCE3EC!important;border-radius:6px!important;background:#fff!important;font:500 12px var(--af-ui)!important;color:#14202C!important;cursor:pointer}.v2f-kd-wasf button:hover{background:#F3F6FA!important}`;
  document.head.append(css);
}
window.afKeyDateSoon = () => kdSoonItems().map(i => ({ date: kdIso(i.d), title: i.t, kind: i.kd ? 'key' : 'milestone' }));
