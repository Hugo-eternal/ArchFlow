/**
 * @patch KD1
 * @title 時程的關鍵日期（客戶 Gate、送件、出貨、展覽…）：與任務分開存在設計（keyDates／keyDateCats，存檔、開檔、復原都保留）；甘特最上方一列「關鍵日期」，匯出帶類別圖例（KD9 起時間軸不畫）
 * @layer engine
 */
/* KD1 (使用者 2026-12-10: 時程有時候不是連續，而是獨立時間點組成; proposal docs/demo/schedule-key-dates.html). A task
 * without a predecessor is a work stream of its own (layout L685), so ten separate dates were ten rows. A key date is
 * not a task: a date, a name, a category, a status — kept in model.keyDates beside the tasks (not in nodes), so the
 * layout, the work streams and older files are unchanged; undo, save and copy carry it with the design. Categories:
 * model.keyDateCats, or the defaults (KD6: 客戶、生產、出貨、正式驗證; first 客戶、法規、出貨、內部審查、展覽).
 * Gantt: a 「關鍵日期」 row on top and the lines through every row (57); the Gantt legend lists the categories (59b).
 * KD9: the timeline does not show them, and the Gantt scale follows the tasks alone (dates outside it are named at the
 * ends of the row). Adding and editing them on screen is KD2; this item gives window.afKeyDates for that and tests. */
// KD6 (使用者 2026-12-10): the defaults are 客戶、生產、出貨、正式驗證, and the categories can be added to, renamed and
// recoloured (59k). A built-in category keeps an empty stored name and is named in the current language; the V2.18.0
// defaults (法規、內部審查、展覽) stay named, and are listed while a key date still uses them.
const KD_BUILTIN = {
  customer: ['客戶', 'Customer', '#2B5C8A'], prod: ['生產', 'Production', '#2E6E62'], ship: ['出貨', 'Shipping', '#C7832F'], verify: ['正式驗證', 'Qualification', '#8E3B6E'],
  reg: ['法規', 'Regulatory', '#5B6B2E'], review: ['內部審查', 'Internal review', '#4F6175'], show: ['展覽', 'Trade show', '#6A5A9A'] };
const KD_DEFAULT_IDS = ['customer', 'prod', 'ship', 'verify'];
const KD_MAX_CATS = 20;
const KD_STATUS = ['todo', 'done', 'moved'];
// KD5: a moved date keeps where it was (was): a hollow ◆ there and an arrow to the new date
const kdWas = k => k.was && k.was !== k.date && kdOk(k.was) ? gtDay(k.was) : null;
const kdTitleOf = (k, t, c) => t + ' · ' + k.date.replace(/-/g, '/') + ' · ' + c.name + (kdWas(k) !== null ? tr(' · 原 ' + k.was.replace(/-/g, '/'), ' · was ' + k.was.replace(/-/g, '/')) : '');
function kdMoveSvg(wx, x, y, col) {
  const s = Math.sign(x - wx) || 1, far = Math.abs(x - wx) > 22;
  return `<g class="v2f-kd-was"><path d="M${wx} ${y - 6}L${wx + 6} ${y}L${wx} ${y + 6}L${wx - 6} ${y}Z" fill="#ffffff" stroke="${col}" stroke-width="1.5"/>`
    + (far ? `<line x1="${wx + 8 * s}" x2="${x - 11 * s}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="1.2" stroke-dasharray="3 3"/><path d="M${x - 9 * s} ${y}L${x - 14 * s} ${y - 4}L${x - 14 * s} ${y + 4}Z" fill="${col}"/>` : '') + '</g>';
}
const kdHex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const kdOk = v => scheduleDay(v) !== null;   // strict: 2027-13-40 is not a date (gtDay would roll it over)
// SQ1 (user 2026-12-13: 關鍵日期上限 100): a schedule holds at most 100 key dates, checked before one is created; opening a
// file still keeps up to 500 (the earlier limit) and counts any past that in the repair notice instead of dropping them silently
const KD_MAX = 100, KD_OPEN_MAX = 500;
function kdLimitReached(add = 1) {
  const have = (model.keyDates || []).length;
  if (have + add <= KD_MAX) return false;
  notify(tr(`已達上限：一張時程最多 ${KD_MAX} 個關鍵日期（目前 ${have}），請刪除不用的項目或分成多張設計。`, `Limit reached: a schedule holds at most ${KD_MAX} key dates (now ${have}). Delete some or split the schedule into more designs.`));
  return true;
}
function kdClean(list, max = KD_OPEN_MAX) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.filter(k => k && typeof k === 'object' && kdOk(k.date) && typeof k.id === 'string' && k.id && !seen.has(k.id) && seen.add(k.id)).slice(0, max).map(k => ({
    id: k.id.slice(0, 40), title: String(k.title ?? '').slice(0, 60), date: k.date, cat: typeof k.cat === 'string' ? k.cat.slice(0, 24) : 'customer',
    status: KD_STATUS.includes(k.status) ? k.status : 'todo', was: kdOk(k.was) ? k.was : null, scope: typeof k.scope === 'string' && k.scope ? k.scope.slice(0, 40) : 'all',
    proj: typeof k.proj === 'string' ? k.proj.slice(0, 40) : '' }));   // KD10: the project (案子) it belongs to; '' is 未分案
}
// KD10 (使用者 2026-12-10: 左側是各案子): the projects the event view lists as rows, in this order
const KD_MAX_PROJS = 50;
function kdProjsClean(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.filter(p => p && typeof p.id === 'string' && p.id && !seen.has(p.id) && seen.add(p.id)).slice(0, KD_MAX_PROJS).map(p => ({ id: p.id.slice(0, 40), name: String(p.name ?? '').slice(0, 30) || tr('未命名案子', 'Untitled project'), sub: String(p.sub ?? '').slice(0, 30) }));
}
function kdCatsClean(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(c => c && typeof c.id === 'string' && c.id && kdHex(c.color)).slice(0, 20).map(c => ({ id: c.id.slice(0, 24), name: String(c.name ?? '').slice(0, 20), color: c.color }));
}
// opening a file: keep what validation would drop (the same way as afStatus, L3387)
afValidatePost[afValidatePost.length] = function keyDatesStep(c, raw) {
  if (raw && raw.schedule && c && typeof c === 'object') {
    const all = kdClean(raw.keyDates, Infinity), k = all.slice(0, KD_OPEN_MAX), cs = kdCatsClean(raw.keyDateCats), ps = kdProjsClean(raw.keyDateProjects);
    if (k.length) c.keyDates = k;
    if (all.length > k.length) afRepairs += all.length - k.length;
    if (Array.isArray(raw.keyDates) && raw.keyDates.length > all.length) afRepairs += raw.keyDates.length - all.length;   // SQ37: key dates with a bad date were dropped without a word
    if (cs.length) c.keyDateCats = cs;
    if (ps.length) c.keyDateProjects = ps;
  }
  return c;
};
const kdList = () => (typeof isSchedule === 'function' && isSchedule() && Array.isArray(model.keyDates) ? model.keyDates.filter(k => kdOk(k.date)) : []);
// categories switched off on screen (KD3 overview chips): drawn nowhere, kept in the file
// SQ7 (user 2026-12-13: A): the categories hidden on screen are kept per design (they used to hide the category in every
// schedule and project opened afterwards); pictures follow the screen and say which categories are hidden; CSV lists all
const KD_HIDDEN_BY = new Map();
const kdHiddenSet = () => { const id = currentDesign()?.id || ''; if (!KD_HIDDEN_BY.has(id)) KD_HIDDEN_BY.set(id, new Set()); return KD_HIDDEN_BY.get(id); };
const KD_HIDDEN = { has: v => kdHiddenSet().has(v), add: v => kdHiddenSet().add(v), delete: v => kdHiddenSet().delete(v), [Symbol.iterator]: () => kdHiddenSet()[Symbol.iterator]() };
const kdShown = () => kdList().filter(k => !KD_HIDDEN.has(kdCat(k).id));
// for a picture's subtitle: 「 · 已隱藏：客戶、量產」 when categories with key dates are hidden
const kdHiddenNote = () => { const names = kdCats().filter(c => KD_HIDDEN.has(c.id) && kdList().some(k => kdCat(k).id === c.id)).map(c => c.name); return names.length ? tr(' · 已隱藏：' + names.join('、'), ' · hidden: ' + names.join(', ')) : ''; };
// the stored list (names as stored), or the defaults plus any older built-in category a key date uses
function kdCatsRaw() {
  if (Array.isArray(model.keyDateCats) && model.keyDateCats.length) return model.keyDateCats.map(c => ({ ...c }));
  const ids = [...KD_DEFAULT_IDS];
  for (const k of Array.isArray(model.keyDates) ? model.keyDates : []) if (KD_BUILTIN[k.cat] && !ids.includes(k.cat)) ids.push(k.cat);
  return ids.map(id => ({ id, name: '', color: KD_BUILTIN[id][2] }));
}
const kdCatName = c => c.name || (KD_BUILTIN[c.id] ? tr(KD_BUILTIN[c.id][0], KD_BUILTIN[c.id][1]) : tr('（未命名類別）', '(untitled category)'));
const kdCats = () => kdCatsRaw().map(c => ({ ...c, name: kdCatName(c) }));
const kdCat = k => kdCats().find(c => c.id === k.cat) || kdCats()[0];
// SQ17: text is measured in the typeface it is drawn in
const kdFontStack = () => typeof fontStack === 'function' && typeof diagramTheme === 'function' ? fontStack(diagramTheme()) : 'sans-serif';
const kdMeasure = (() => { let ctx = null; return s => { try { ctx = ctx || document.createElement('canvas').getContext('2d'); ctx.font = '600 12px ' + kdFontStack(); return ctx.measureText(s).width; } catch (e) { return s.length * 12; } }; })();
// KD9 (使用者 2026-12-10: 事件與時間軸脫鉤): the timeline no longer draws the key dates (KD1 drew dashed lines through
// the cards); they stay in the Gantt chart (below) and the event view (59i)
// Gantt (57): the top row and the lines. KD7 (使用者 2026-12-10, 做法 C; then 三層、最多 5 個字): dates a few days
// apart used to hide the earlier name (it was drawn only with room before the next marker). A name shows at most five
// characters (a letter, digit or space counts as half: 「客戶 Gate…」), the rest as 「…」 with the full name in the
// tooltip. Each date goes on the first of three levels where its ◆ clears the name before it; with none, it joins the
// nearest group: every ◆ stays on its own date, the group is named after its last date, right after that ◆, and a
// 「+N」 chip stands for the others (its tooltip lists them, pressing it selects the earliest; the list on the left
// lists them all). The row is as many levels tall as are used. The export draws the same plan (59b).
const KD_ROW = 30, KD_LEVEL = 22, KD_LEVELS = 3, KD_NAME = 5;
const kdChipW = n => kdMeasure('+' + n) + 14;
// at most five characters wide: CJK and other full-width characters count 1, the rest 0.5
function kdShortName(t) {
  let w = 0, out = '';
  for (const ch of t) { w += /[\u2E80-\uFFFF]/.test(ch) && !/[\uFF61-\uFF9F]/.test(ch) ? 1 : 0.5; if (w > KD_NAME) return out.trimEnd() + '…'; out += ch; }
  return out;
}
// shorten with the same measure the plan used (only at the right edge of the chart)
const kdFitText = (t, px) => { if (kdMeasure(t) <= px) return t; const c = [...t]; while (c.length && kdMeasure(c.join('') + '…') > px) c.pop(); return c.join('') + '…'; };
// KD9: only the dates inside the chart's days [a, b]; the rest are named at the ends of the row, under the levels
const KD_HINT = 16;
function kdGanttPlan(X, dw, W, a, b) {
  const inside = k => { const d = gtDay(k.date); return d >= a && d <= b; }, all = kdShown();
  const before = all.filter(k => gtDay(k.date) < a).sort((p, q) => q.date.localeCompare(p.date)), after = all.filter(k => gtDay(k.date) > b).sort((p, q) => p.date.localeCompare(q.date));
  const items = all.filter(inside).map(k => { const t = k.title || tr('（未命名）', '(untitled)'); return { k, x: X(gtDay(k.date)) + dw / 2, wx: kdWas(k) === null ? null : X(kdWas(k)) + dw / 2, c: kdCat(k), t, disp: kdShortName(t), more: [] }; })
    .sort((a, b) => a.x - b.x || a.k.date.localeCompare(b.k.date));
  const LV = [...Array(KD_LEVELS).keys()], last = LV.map(() => null), chip = o => o.more.length ? 6 + kdChipW(o.more.length) : 0;
  const end = o => o ? o.lx + o.lw + chip(o) : -1e9, fit = o => { o.lw = Math.max(0, Math.min(o.full, W - o.lx - chip(o) - 4)); };
  for (const it of items) {
    it.lx = it.x + 11; it.full = kdMeasure(it.disp) + 8; it.name = it; fit(it);
    const lv = LV.find(l => end(last[l]) + 6 <= it.x - 9);
    if (lv !== undefined) { it.level = lv; last[lv] = it; continue; }
    // the group whose last ◆ is nearest
    const tail = o => o.more.length ? o.more[o.more.length - 1].x : o.x, l = LV.reduce((a, k) => tail(last[k]) > tail(last[a]) ? k : a, 0);
    // join the nearest group: the group is named after its last date, right after that ◆; 「+N」 stands for the others
    const o = last[l];
    it.level = l; it.owner = o; o.more.push(it);
    o.name = it; o.full = it.full;
    o.lx = Math.max(o.lx, it.x + 11); fit(o);
  }
  return { items, before, after, h: KD_ROW + KD_LEVEL * Math.max(0, ...items.map(i => i.level)) + (before.length || after.length ? KD_HINT : 0) };
}
function gtKdBody(r, H, W) {
  const p = r.plan, rowY = r.y;
  if (!p || !(p.items.length || p.before.length || p.after.length)) return '';
  let s = `<rect x="0" y="${rowY}" width="${W}" height="${p.h}" fill="#F7F4EE"/>`, labels = '';
  // KD9: dates outside the chart, at the foot of the row: the nearest one named, the others counted (tooltip lists all)
  const hint = (ks, right) => { if (!ks.length) return ''; const k = ks[0], t = (right ? '→ ' : '← ') + k.date.slice(5).replace('-', '/') + ' ' + kdShortName(k.title || tr('（未命名）', '(untitled)')) + (ks.length > 1 ? ' +' + (ks.length - 1) : '');
    return `<g class="v2f-gt-kdout"><title>${gtEsc((right ? tr('圖表範圍之後：', 'After the chart: ') : tr('圖表範圍之前：', 'Before the chart: ')) + ks.map(x => x.date.replace(/-/g, '/') + ' ' + (x.title || '')).join('、'))}</title><text x="${right ? W - 8 : 8}" y="${rowY + p.h - 5}"${right ? ' text-anchor="end"' : ''} font-size="12" font-weight="600" fill="#4F6175">${gtEsc(t)}</text></g>`; };
  labels += hint(p.before, false) + hint(p.after, true);
  for (const it of p.items) {
    const cy = rowY + 15 + it.level * KD_LEVEL, col = safeCssColor(it.c.color), op = it.k.status === 'done' ? ' opacity="0.5"' : '';
    s += `<g class="v2f-gt-kd" data-kd="${gtEsc(it.k.id)}"${op}><title>${gtEsc(kdTitleOf(it.k, it.t, it.c))}</title>`
      + `<line x1="${it.x}" x2="${it.x}" y1="${cy}" y2="${H}" stroke="${col}" stroke-width="1.2" stroke-dasharray="5 4"/>`
      + (it.wx === null ? '' : kdMoveSvg(it.wx, it.x, cy, col))   // KD5
      + `<path d="M${it.x} ${cy - 7}L${it.x + 7} ${cy}L${it.x} ${cy + 7}L${it.x - 7} ${cy}Z" fill="${col}" stroke="#fff" stroke-width="1.5"/></g>`;
    if (it.owner || it.lw < 20) continue;
    // the name (and the chip) on top of every line, on the row colour; the name selects its date, 「+N」 the earliest
    const group = [it, ...it.more], nm = it.name, others = group.filter(x => x !== nm), ty = cy + 4, nh = kdHits(nm.k).length;
    labels += `<g class="v2f-gt-kdlab" data-kd="${gtEsc(nm.k.id)}"${nm.k.status === 'done' ? ' opacity="0.5"' : ''}><title>${gtEsc(kdTitleOf(nm.k, nm.t, nm.c))}</title>`
      + `<rect x="${it.lx - 3}" y="${cy - 9}" width="${it.lw}" height="18" rx="4" fill="${nh ? '#ffffff' : '#F7F4EE'}"${nh ? ' stroke="#B8321F" stroke-width="1.5"' : ''}/>`   // KD3: red frame
      + `<text x="${it.lx}" y="${ty}" ${GT_TXT.lab}>${gtEsc(kdFitText(nm.disp, it.lw - 8))}</text></g>`;
    if (others.length) {
      const cx = it.lx + it.lw + 3, cw = kdChipW(others.length), mh = others.some(x => kdHits(x.k).length);
      labels += `<g class="v2f-gt-kdlab v2f-gt-kdmore" data-kd="${gtEsc(group[0].k.id)}"><title>${gtEsc(others.map(x => kdTitleOf(x.k, x.t, x.c)).join('\n'))}</title>`
        + `<rect x="${cx}" y="${cy - 9}" width="${cw}" height="18" rx="9" fill="#ffffff" stroke="${mh ? '#B8321F' : '#9AA8B6'}" stroke-width="${mh ? 1.5 : 1}"/>`
        + `<text x="${cx + cw / 2}" y="${ty}" text-anchor="middle" font-size="12" font-weight="600" fill="#33414F">+${others.length}</text></g>`;
    }
  }
  return s + labels;
}
function kdAdd(o = {}) {
  if (!isSchedule() || !kdOk(o.date) || kdLimitReached(1)) return null;
  const k = kdClean([{ id: 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cat: kdCats()[0].id, ...o }])[0];
  model.keyDates = [...(model.keyDates || []), k];
  render(); commit();
  return k.id;
}
function kdUpdate(id, patch) {
  const k = (model.keyDates || []).find(x => x.id === id);
  if (!k) return false;
  const next = kdClean([{ ...k, ...patch, id }])[0];
  if (!next) return false;
  // SQ15: a date moved or typed stays in the range the date fields take (SD10); a file keeps what it has
  const r = window.afScheduleDates?.range?.();
  if (r && patch.date !== undefined && next.date !== k.date && (next.date < r.min || next.date > r.max)) { notify(tr('日期需在 ' + r.min.replace(/-/g, '/') + '–' + r.max.replace(/-/g, '/') + ' 之間。', 'Dates must be between ' + r.min + ' and ' + r.max + '.')); return false; }
  Object.assign(k, next);
  render(); commit();
  return true;
}
// projects (KD10): one undo step each; a project with key dates is not removed
const kdProjs = () => Array.isArray(model.keyDateProjects) ? model.keyDateProjects : [];
const kdProj = k => kdProjs().find(p => p.id === k.proj) || null;
const kdProjUsed = id => (model.keyDates || []).filter(k => (k.proj || '') === id).length;
function kdProjsSet(list, keyDates) {
  const ps = kdProjsClean(list);
  if (ps.length) model.keyDateProjects = ps; else delete model.keyDateProjects;
  if (keyDates) model.keyDates = keyDates;
  render(); commit();
}
function kdProjAdd(o = {}, forKey = null) {
  const list = kdProjs().map(p => ({ ...p }));
  if (list.length >= KD_MAX_PROJS) return null;
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  list.push({ id, name: String(o.name ?? '').trim() || tr('新案子', 'New project'), sub: String(o.sub ?? '').trim() });
  kdProjsSet(list, forKey ? (model.keyDates || []).map(k => k.id === forKey ? { ...k, proj: id } : k) : null);
  return id;
}
function kdProjUpdate(id, patch) {
  const list = kdProjs().map(p => ({ ...p })), p = list.find(x => x.id === id);
  if (!p) return false;
  const next = { name: patch.name !== undefined ? String(patch.name).trim() || p.name : p.name, sub: patch.sub !== undefined ? String(patch.sub).trim() : p.sub };
  if (next.name === p.name && next.sub === p.sub) return false;
  Object.assign(p, next);
  kdProjsSet(list);
  return true;
}
function kdProjMove(id, by) {
  const list = kdProjs().map(p => ({ ...p })), i = list.findIndex(p => p.id === id), j = i + by;
  if (i < 0 || j < 0 || j >= list.length) return false;
  [list[i], list[j]] = [list[j], list[i]];
  kdProjsSet(list);
  return true;
}
function kdProjRemove(id) {
  if (kdProjUsed(id) || !kdProjs().some(p => p.id === id)) return false;
  kdProjsSet(kdProjs().filter(p => p.id !== id));
  return true;
}
// categories (KD6): every change is one undo step; the list is stored from the first change on
function kdCatsSet(list, keyDates) {
  model.keyDateCats = kdCatsClean(list);
  if (keyDates) model.keyDates = keyDates;
  render(); commit();
}
const kdCatUsed = id => (model.keyDates || []).filter(k => k.cat === id).length;
function kdCatAdd(o = {}, forKey = null) {
  const list = kdCatsRaw();
  if (list.length >= KD_MAX_CATS || !kdHex(o.color)) return null;
  const id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  list.push({ id, name: String(o.name ?? '').trim().slice(0, 20) || tr('新類別', 'New category'), color: o.color.toLowerCase() });
  // added from a key date's panel: that key date takes the new category in the same step
  kdCatsSet(list, forKey ? (model.keyDates || []).map(k => k.id === forKey ? { ...k, cat: id } : k) : null);
  return id;
}
function kdCatUpdate(id, patch) {
  const list = kdCatsRaw(), c = list.find(x => x.id === id);
  if (!c) return false;
  const next = { name: c.name, color: c.color };
  if (patch.color !== undefined && kdHex(patch.color)) next.color = patch.color.toLowerCase();
  if (patch.name !== undefined) {
    let n = String(patch.name).trim().slice(0, 20);
    if (KD_BUILTIN[id] && n === kdCatName({ id, name: '' })) n = '';   // back to the built-in name (and its translation)
    if (!n && !KD_BUILTIN[id]) n = c.name;                              // a category of its own keeps a name
    next.name = n;
  }
  if (next.name === c.name && next.color.toLowerCase() === c.color.toLowerCase()) return false;
  Object.assign(c, next);
  kdCatsSet(list);
  return true;
}
// only a category no key date uses, and never the last one
function kdCatRemove(id) {
  const list = kdCatsRaw();
  if (list.length < 2 || kdCatUsed(id) || !list.some(c => c.id === id)) return false;
  KD_HIDDEN.delete(id);
  kdCatsSet(list.filter(c => c.id !== id));
  return true;
}
function kdRemove(id) {
  const before = (model.keyDates || []).length;
  model.keyDates = (model.keyDates || []).filter(k => k.id !== id);
  if (!model.keyDates.length) delete model.keyDates;
  if (before === (model.keyDates || []).length) return false;
  render(); commit();
  return true;
}
window.afKeyDates = {
  list: () => kdList().map(k => ({ ...k })), cats: () => kdCats().map(c => ({ ...c })),
  add: kdAdd, update: kdUpdate, remove: kdRemove, addCat: kdCatAdd, updateCat: kdCatUpdate, removeCat: kdCatRemove,
  projs: () => kdProjs().map(p => ({ ...p })), addProj: kdProjAdd, updateProj: kdProjUpdate, moveProj: kdProjMove, removeProj: kdProjRemove,
};
