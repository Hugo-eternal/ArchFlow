/**
 * @patch KD1
 * @title 時程的關鍵日期（客戶 Gate、送件、出貨、展覽…）：與任務分開存在設計（keyDates／keyDateCats，存檔、開檔、復原都保留），時間軸畫貫穿的標記線、標籤在卡片上方錯開、不佔列；甘特最上方一列「關鍵日期」；匯出帶標記與類別圖例
 * @layer engine
 */
/* KD1 (使用者 2026-12-10: 時程有時候不是連續，而是獨立時間點組成; proposal docs/demo/schedule-key-dates.html). A task
 * without a predecessor is a work stream of its own (layout L685), so ten separate dates were ten rows. A key date is
 * not a task: a date, a name, a category, a status — kept in model.keyDates beside the tasks (not in nodes), so the
 * layout, the work streams and older files are unchanged; undo, save and copy carry it with the design. Categories:
 * model.keyDateCats, or the defaults (KD6: 客戶、生產、出貨、正式驗證; first 客戶、法規、出貨、內部審查、展覽).
 * Timeline: a dashed line in the category colour through all the cards, ◆ just above them and the name above that, in
 * up to two rows so names do not overlap. The timeline is not to date scale (equal steps, or 依日期比例 with pushed-apart
 * tasks), so a date's x is interpolated between the tasks' start dates and their points on the axis, and extended at
 * the ends. Gantt: a 「關鍵日期」 row on top and the lines through every row (57); the dates widen the scale and count
 * for folding. Export: the timeline picture (engine L754) adds the group and a category legend and makes room for
 * them; the Gantt legend lists the categories (59b). Adding and editing them on screen is KD2; this item gives
 * window.afKeyDates for that and for tests. */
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
function kdClean(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.filter(k => k && typeof k === 'object' && kdOk(k.date) && typeof k.id === 'string' && k.id && !seen.has(k.id) && seen.add(k.id)).slice(0, 500).map(k => ({
    id: k.id.slice(0, 40), title: String(k.title ?? '').slice(0, 60), date: k.date, cat: typeof k.cat === 'string' ? k.cat.slice(0, 24) : 'customer',
    status: KD_STATUS.includes(k.status) ? k.status : 'todo', was: kdOk(k.was) ? k.was : null, scope: typeof k.scope === 'string' && k.scope ? k.scope.slice(0, 40) : 'all' }));
}
function kdCatsClean(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(c => c && typeof c.id === 'string' && c.id && kdHex(c.color)).slice(0, 20).map(c => ({ id: c.id.slice(0, 24), name: String(c.name ?? '').slice(0, 20), color: c.color }));
}
// opening a file: keep what validation would drop (the same way as afStatus, L3387)
afValidatePost[afValidatePost.length] = function keyDatesStep(c, raw) {
  if (raw && raw.schedule && c && typeof c === 'object') {
    const k = kdClean(raw.keyDates), cs = kdCatsClean(raw.keyDateCats);
    if (k.length) c.keyDates = k;
    if (cs.length) c.keyDateCats = cs;
  }
  return c;
};
const kdList = () => (typeof isSchedule === 'function' && isSchedule() && Array.isArray(model.keyDates) ? model.keyDates.filter(k => kdOk(k.date)) : []);
// categories switched off on screen (KD3 overview chips): drawn nowhere, kept in the file
const KD_HIDDEN = new Set();
const kdShown = () => kdList().filter(k => !KD_HIDDEN.has(kdCat(k).id));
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
const kdSpans = () => kdShown().map(k => { const d = gtDay(k.date), w = kdWas(k) ?? d; return [Math.min(d, w), Math.max(d, w)]; });   // KD5: and where a moved date was
const kdMeasure = (() => { let ctx = null; return s => { try { ctx = ctx || document.createElement('canvas').getContext('2d'); ctx.font = '600 12px Arial, "Microsoft JhengHei", sans-serif'; return ctx.measureText(s).width; } catch (e) { return s.length * 12; } }; })();
// the timeline's x for a day: between the tasks' start dates and their points on the axis, extended at the ends
function kdTimelineX() {
  const pts = model.nodes.map(n => ({ d: gtSpan(n)?.[0], x: n.axisX })).filter(p => p.d != null && Number.isFinite(p.x)).sort((a, b) => a.d - b.d || a.x - b.x);
  const m = [];
  for (const p of pts) if (!m.length || (p.d > m[m.length - 1].d && p.x > m[m.length - 1].x)) m.push(p);
  if (!m.length) return null;
  const rate = (a, b) => Math.max(3, Math.min(40, (b.x - a.x) / (b.d - a.d))), L = m.length;
  return d => {
    if (L === 1) return m[0].x + (d - m[0].d) * 12;
    if (d <= m[0].d) return m[0].x - (m[0].d - d) * rate(m[0], m[1]);
    if (d >= m[L - 1].d) return m[L - 1].x + (d - m[L - 1].d) * rate(m[L - 2], m[L - 1]);
    for (let i = 1; i < L; i++) if (d <= m[i].d) { const a = m[i - 1], b = m[i]; return a.x + (b.x - a.x) * (d - a.d) / (b.d - a.d); }
    return m[L - 1].x;
  };
}
// the timeline group: lines, ◆ and names (two rows); with `legend`, the categories under the cards (export)
function kdTimelineSvg(legend = false) {
  const ks = kdShown(), xOf = ks.length && model.nodes.length ? kdTimelineX() : null;
  if (!xOf) return null;
  // from above the cards down past the lowest card or axis line (a lower branch runs its line under its cards)
  const top = Math.min(...model.nodes.map(n => n.y)), bot = Math.max(...model.nodes.map(n => Math.max(n.y + (n.h || 0), Number.isFinite(n.axisY) ? n.axisY + 14 : 0)));
  const items = ks.map(k => ({ k, x: xOf(gtDay(k.date)), wx: kdWas(k) === null ? null : xOf(kdWas(k)), c: kdCat(k), t: k.title || tr('（未命名）', '(untitled)') })).sort((a, b) => a.x - b.x);
  const ends = [-1e9, -1e9];
  let s = '';
  for (const it of items) {
    const w = kdMeasure(it.t) + 10, row = ends[0] <= it.x - w / 2 ? 0 : ends[1] <= it.x - w / 2 ? 1 : ends[0] <= ends[1] ? 0 : 1;
    ends[row] = it.x + w / 2; it.row = row;
    const ly = top - 24 - row * 16, dy = top - 11, op = it.k.status === 'done' ? ' opacity="0.5"' : '', col = gtEsc(it.c.color);
    s += `<g class="v2f-kd-item" data-kd="${gtEsc(it.k.id)}"${op}><title>${gtEsc(kdTitleOf(it.k, it.t, it.c))}</title>`
      + `<line x1="${it.x}" x2="${it.x}" y1="${dy}" y2="${bot + 8}" stroke="${col}" stroke-width="1.5" stroke-dasharray="5 4"/>`
      + (it.wx === null ? '' : kdMoveSvg(it.wx, it.x, dy, col))   // KD5
      + (legend ? '' : `<line class="v2f-kd-hit" x1="${it.x}" x2="${it.x}" y1="${dy}" y2="${bot + 8}" stroke="#ffffff" stroke-opacity="0" stroke-width="12"/>`)   // KD2: a wider target to press, on screen only
      + `<path d="M${it.x} ${dy - 7}L${it.x + 7} ${dy}L${it.x} ${dy + 7}L${it.x - 7} ${dy}Z" fill="${col}" stroke="#ffffff" stroke-width="1.5"/>`
      // KD3 (59h): a task still runs on this day: the name in a red frame
      + (kdHits(it.k).length ? `<rect x="${it.x - w / 2 + 1}" y="${ly - 13}" width="${w - 2}" height="17" rx="4" fill="#ffffff" stroke="#B8321F" stroke-width="1.5"/>` : '')
      + `<text x="${it.x}" y="${ly}" text-anchor="middle" font-size="12" font-weight="600" fill="#14202C" stroke="#ffffff" stroke-width="4" paint-order="stroke">${gtEsc(it.t)}</text></g>`;
  }
  let box = { left: Math.min(...items.map(i => Math.min(i.x - (kdMeasure(i.t) + 10) / 2, (i.wx ?? 1e9) - 8))), right: Math.max(...items.map(i => Math.max(i.x + (kdMeasure(i.t) + 10) / 2, (i.wx ?? -1e9) + 8))), top: top - 24 - (items.some(i => i.row) ? 16 : 0) - 14, bottom: bot + 10 };
  if (legend) {
    const used = [...new Map(items.map(i => [i.c.id, i.c])).values()], ly = bot + 34, lx0 = Math.min(...model.nodes.map(n => n.x));
    let x = lx0;
    s += `<g class="v2f-kd-legend"><text x="${x}" y="${ly + 4}" font-size="12" font-weight="600" fill="#4F6175">${tr('關鍵日期', 'Key dates')}</text>`;
    x += kdMeasure(tr('關鍵日期', 'Key dates')) + 14;
    for (const c of used) { s += `<path d="M${x + 6} ${ly - 6}L${x + 12} ${ly}L${x + 6} ${ly + 6}L${x} ${ly}Z" fill="${gtEsc(c.color)}"/><text x="${x + 17}" y="${ly + 4}" font-size="12" fill="#33414F">${gtEsc(c.name)}</text>`; x += 17 + kdMeasure(c.name) + 16; }
    if (items.some(i => i.wx !== null)) { const t = tr('原日期（已延期）', 'Original date (moved)'); s += `<path d="M${x + 6} ${ly - 6}L${x + 12} ${ly}L${x + 6} ${ly + 6}L${x} ${ly}Z" fill="#ffffff" stroke="#4F6175" stroke-width="1.5"/><text x="${x + 17}" y="${ly + 4}" font-size="12" fill="#33414F">${t}</text>`; x += 17 + kdMeasure(t) + 16; }   // KD5
    s += '</g>';
    box = { ...box, left: Math.min(box.left, lx0), right: Math.max(box.right, x), bottom: ly + 14 };
  }
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'v2f-kd');
  g.innerHTML = s;
  return { g, box };
}
// on screen: the group sits in #edges, which the engine redraws; put it back whenever it is missing or out of date
const kdSig = () => JSON.stringify(model.keyDates || []) + JSON.stringify(model.keyDateCats || []) + model.nodes.map(n => [n.axisX, n.y, n.h, n.startDate, n.deadline]).join('|');
function kdEnsure() {
  const e = document.getElementById('edges');
  if (!e) return;
  const has = e.querySelector(':scope > g.v2f-kd'), sig = kdShown().length ? kdSig() + [...KD_HIDDEN].join() : '';
  if (!sig) { has?.remove(); return; }
  if (has && has.dataset.sig === sig && e.lastElementChild === has) return;
  has?.remove();
  const r = kdTimelineSvg(false);
  if (r) { r.g.dataset.sig = sig; e.append(r.g); }
}
{
  let q = 0;
  const queue = () => { if (!q) q = requestAnimationFrame(() => { q = 0; kdEnsure(); }); };
  const ours = m => [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && n.classList?.contains('v2f-kd'));
  new MutationObserver(ms => { if (ms.every(ours)) return; queue(); }).observe(document.body, { childList: true, subtree: true });
  queue();
}
// Gantt (57): the top row and the lines. KD7 (使用者 2026-12-10, 做法 C): dates a few days apart used to hide the
// earlier name (it was drawn only with room before the next marker). Now each date goes on the first of two levels
// where its ◆ clears the name before it; with no such level, the name in the way is shortened (to no less than about
// four characters; to one when the date is not right next to a group) to make room; failing that, the date joins
// the nearest group: every ◆ stays on its own date, the group is named after its last date, right after that ◆, and a
// 「+N」 chip stands for the others (its tooltip lists them, pressing it selects the earliest; the list on the left
// lists them all). The row is one level tall unless the second is used. The export draws the same plan (59b).
const KD_ROW = 30, KD_LEVEL = 22, KD_MIN_LABEL = 52, KD_NEAR = 30;
const kdChipW = n => kdMeasure('+' + n) + 14;
// shorten with the same measure the plan used (gtxFit estimates, and cut names that fitted)
const kdFitText = (t, px) => { if (kdMeasure(t) <= px) return t; const c = [...t]; while (c.length && kdMeasure(c.join('') + '…') > px) c.pop(); return c.join('') + '…'; };
function kdGanttPlan(X, dw, W) {
  const items = kdShown().map(k => ({ k, x: X(gtDay(k.date)) + dw / 2, wx: kdWas(k) === null ? null : X(kdWas(k)) + dw / 2, c: kdCat(k), t: k.title || tr('（未命名）', '(untitled)'), more: [] }))
    .sort((a, b) => a.x - b.x || a.k.date.localeCompare(b.k.date));
  const last = [null, null], chip = o => o.more.length ? 6 + kdChipW(o.more.length) : 0;
  const end = o => o ? o.lx + o.lw + chip(o) : -1e9, fit = o => { o.lw = Math.max(0, Math.min(o.full, W - o.lx - chip(o) - 4)); };
  for (const it of items) {
    it.lx = it.x + 11; it.full = kdMeasure(it.t) + 8; it.short = kdMeasure([...it.t][0] + '…') + 8; it.name = it; fit(it);
    let lv = [0, 1].find(l => end(last[l]) + 6 <= it.x - 9);
    // the group whose last ◆ is nearest
    const tail = o => o.more.length ? o.more[o.more.length - 1].x : o.x, l = lv === undefined ? (tail(last[0]) >= tail(last[1]) ? 0 : 1) : 0;
    if (lv === undefined) {
      // shorten the name in the way, on the level that keeps the longer name: to about four characters, or, when
      // this ◆ is not right next to a group (joining it would carry a name away from its own date), to about two
      const cut = short => [0, 1].map(k => ({ k, room: it.x - 9 - 6 - last[k].lx - chip(last[k]) })).filter(o => o.room >= Math.min(short ? last[o.k].short : KD_MIN_LABEL, last[o.k].full)).sort((a, b) => b.room - a.room)[0];
      const c = cut(false) || (it.x - tail(last[l]) > KD_NEAR ? cut(true) : null);
      if (c) { last[c.k].lw = c.room; lv = c.k; }
    }
    if (lv !== undefined) { it.level = lv; last[lv] = it; continue; }
    // join the nearest group: the group is named after its last date, right after that ◆; 「+N」 stands for the others
    const o = last[l];
    it.level = l; it.owner = o; o.more.push(it);
    o.name = it; o.full = it.full; o.short = it.short;
    o.lx = Math.max(o.lx, it.x + 11); fit(o);
  }
  return { items, h: items.some(i => i.level === 1) ? KD_ROW + KD_LEVEL : KD_ROW };
}
function gtKdBody(r, H, W) {
  const p = r.plan, rowY = r.y;
  if (!p || !p.items.length) return '';
  let s = `<rect x="0" y="${rowY}" width="${W}" height="${p.h}" fill="#F7F4EE"/>`, labels = '';
  for (const it of p.items) {
    const cy = rowY + 15 + it.level * KD_LEVEL, col = gtEsc(it.c.color), op = it.k.status === 'done' ? ' opacity="0.5"' : '';
    s += `<g class="v2f-gt-kd" data-kd="${gtEsc(it.k.id)}"${op}><title>${gtEsc(kdTitleOf(it.k, it.t, it.c))}</title>`
      + `<line x1="${it.x}" x2="${it.x}" y1="${cy}" y2="${H}" stroke="${col}" stroke-width="1.2" stroke-dasharray="5 4"/>`
      + (it.wx === null ? '' : kdMoveSvg(it.wx, it.x, cy, col))   // KD5
      + `<path d="M${it.x} ${cy - 7}L${it.x + 7} ${cy}L${it.x} ${cy + 7}L${it.x - 7} ${cy}Z" fill="${col}" stroke="#fff" stroke-width="1.5"/></g>`;
    if (it.owner || it.lw < 20) continue;
    // the name (and the chip) on top of every line, on the row colour; the name selects its date, 「+N」 the earliest
    const group = [it, ...it.more], nm = it.name, others = group.filter(x => x !== nm), ty = cy + 4, nh = kdHits(nm.k).length;
    labels += `<g class="v2f-gt-kdlab" data-kd="${gtEsc(nm.k.id)}"${nm.k.status === 'done' ? ' opacity="0.5"' : ''}><title>${gtEsc(kdTitleOf(nm.k, nm.t, nm.c))}</title>`
      + `<rect x="${it.lx - 3}" y="${cy - 9}" width="${it.lw}" height="18" rx="4" fill="${nh ? '#ffffff' : '#F7F4EE'}"${nh ? ' stroke="#B8321F" stroke-width="1.5"' : ''}/>`   // KD3: red frame
      + `<text x="${it.lx}" y="${ty}" ${GT_TXT.lab}>${gtEsc(kdFitText(nm.t, it.lw - 8))}</text></g>`;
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
  if (!isSchedule() || !kdOk(o.date)) return null;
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
  Object.assign(k, next);
  render(); commit();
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
  svg: legend => kdTimelineSvg(!!legend)?.g || null, bounds: legend => kdTimelineSvg(!!legend)?.box || null,
};
