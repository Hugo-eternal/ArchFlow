/**
 * @patch GT7
 * @title 甘特收折空白期：工具列「收折空白期」開關與門檻（預設 4 週，可調 1–52）；連續沒有任務進行的期間收成斷軸「⋯ N 週」，點一下展開或收起；今天所在的期間不收；拖曳不會落在收折區；匯出與畫面一致並註明
 * @layer shell
 * @anchor editor .af2-cmdbar
 */
/* GT7 (2026-12-09, user chose B; threshold 4 weeks by default and adjustable). Long plans have periods where nothing
 * runs (waiting for certification, a gap between phases). With 收折空白期 on, such a period of at least N weeks becomes
 * a 44 px break with zigzag edges and its length (「⋯ 12 週」). Two days stay visible on each side, so the bars next to
 * it keep their ends in view. Today always counts as busy, so the today line is never folded away.
 * Clicking a break opens that period at full scale (a 「收起」 tab then closes it again); which breaks are open is not
 * saved. The on / off switch and the threshold are Gantt settings (GT6: designs[].gantt.fold, not undo steps).
 * Geometry: gtMap gives the screen x of a day (X) and the day at an x (inv) with the folds taken out; gtChart (57),
 * dragging (58) and export (59b) all use it. While a bar is dragged the folds are held (GT.lock.folds), and a pointer
 * over a break counts as the day next to it, so a drag never lands inside a folded period; once dropped, the folds
 * are worked out again from the new dates. */
const GT_FOLD_W = 44, GT_FOLD_KEEP = 2;
GT.open = new Set();   // breaks opened by a click (by their first folded day), this session only
// folded periods: gaps between busy days (tasks, and today when given) of at least fold.weeks weeks
function gtFolds(spans, today, a, b, fold) {
  if (!fold?.on) return [];
  const busy = [...spans.map(s => [s[0], s[1]]), ...(today === null || today === undefined ? [] : [[today, today]])].sort((x, y) => x[0] - y[0]);
  const merged = [];
  for (const s of busy) { const last = merged.at(-1); if (last && s[0] <= last[1] + 1) last[1] = Math.max(last[1], s[1]); else merged.push([...s]); }
  const out = [], min = Math.max(1, fold.weeks || 4) * 7;
  for (let i = 1; i < merged.length; i++) {
    const gap0 = merged[i - 1][1] + 1, gap1 = merged[i][0] - 1;
    if (gap1 - gap0 + 1 < min) continue;
    const s = Math.max(a, gap0 + GT_FOLD_KEEP), e = Math.min(b, gap1 - GT_FOLD_KEEP);
    if (e - s + 1 >= 7) out.push({ s, e, len: e - s + 1, open: GT.open.has(s) });
  }
  return out;
}
// day ↔ x with the closed folds taken out; folded(d) is true for a day inside a closed fold
function gtMap(a, b, dw, folds) {
  const closed = folds.filter(f => !f.open);
  const X = d => {
    let shift = 0;
    for (const f of closed) {
      if (d < f.s) break;
      if (d <= f.e + 1) return (f.s - a) * dw - shift + (d - f.s) / f.len * GT_FOLD_W;
      shift += f.len * dw - GT_FOLD_W;
    }
    return (d - a) * dw - shift;
  };
  // the (fractional) day at x; over a break, the day just outside it on that side
  const inv = x => {
    let shift = 0;
    for (const f of closed) {
      const fx = (f.s - a) * dw - shift;
      if (x < fx) break;
      if (x <= fx + GT_FOLD_W) return x < fx + GT_FOLD_W / 2 ? f.s - 0.5 : f.e + 1.5;
      shift += f.len * dw - GT_FOLD_W;
    }
    return a + (x + shift) / dw;
  };
  return { X, inv, W: X(b + 1), folded: d => closed.some(f => d >= f.s && d <= f.e) };
}
function gtFoldMarks(folds, X, H, HH) {
  let head = '', body = '';
  const fmt = n => { const t = new Date(n * 864e5); return t.getUTCFullYear() + '/' + String(t.getUTCMonth() + 1).padStart(2, '0') + '/' + String(t.getUTCDate()).padStart(2, '0'); };
  for (const f of folds) {
    const x = X(f.s), weeks = Math.round(f.len / 7), len = tr(weeks + ' 週', weeks + (weeks === 1 ? ' wk' : ' wks'));
    if (f.open) {
      head += `<g class="v2f-gt-fold is-open" data-fold="${f.s}" style="cursor:pointer"><rect x="${x + 2}" y="22" width="40" height="18" rx="4" fill="#EEF2F7" stroke="#C9D2DB"/><text x="${x + 22}" y="35" text-anchor="middle" font-size="11" fill="#4F6175">${tr('收起', 'Fold')}</text><title>${tr('收起這段空白期', 'Fold this empty period')}（${fmt(f.s)} → ${fmt(f.e)}）</title></g>`;
      continue;
    }
    const zig = x0 => { let p = `M${x0} 0`; for (let y = 0; y + 12 <= H; y += 12) p += `L${x0 + 3} ${y + 6}L${x0} ${y + 12}`; return p; };
    body += `<g class="v2f-gt-fold" data-fold="${f.s}" style="cursor:pointer"><rect x="${x}" y="0" width="${GT_FOLD_W}" height="${H}" fill="#F1F4F8"/><path d="${zig(x + 2)}" fill="none" stroke="#C3CDD8"/><path d="${zig(x + GT_FOLD_W - 5)}" fill="none" stroke="#C3CDD8"/><title>${tr('已收折 ', 'Folded ')}${fmt(f.s)} → ${fmt(f.e)}${tr('（' + len + '）', ' (' + len + ')')}${tr('；點一下展開', '; click to open')}</title></g>`;
    head += `<g class="v2f-gt-fold" data-fold="${f.s}" style="cursor:pointer"><rect x="${x}" y="0" width="${GT_FOLD_W}" height="${HH}" fill="#F1F4F8"/><text x="${x + GT_FOLD_W / 2}" y="17" text-anchor="middle" font-size="12" font-weight="600" fill="#607386">⋯</text><text x="${x + GT_FOLD_W / 2}" y="37" text-anchor="middle" font-size="11" fill="#607386">${len}</text><title>${tr('已收折 ', 'Folded ')}${fmt(f.s)} → ${fmt(f.e)}${tr('；點一下展開', '; click to open')}</title></g>`;
  }
  return { head, body };
}
function gtToggleFold(s) {
  if (GT.open.has(s)) GT.open.delete(s); else GT.open.add(s);
  gtDraw();
}
// toolbar: 收折空白期 and its threshold, after 時間軸｜甘特 (Gantt view only)
const FOLD_ICON = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h5"/><path d="M16 12h5"/><path d="M10 6l-2 3 2 3-2 3 2 3"/><path d="M15 6l-2 3 2 3-2 3 2 3"/></svg>';
function gtFoldTools() {
  const seg = document.querySelector('.af2-cmdbar .v2f-viewseg');
  if (!seg) return;
  let btn = document.querySelector('.af2-cmdbar .v2f-gt-foldbtn'), wk = document.querySelector('.af2-cmdbar .v2f-gt-foldwk');
  if (!btn) {
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'af2-tool is-toggle v2f-gt-foldbtn';
    btn.innerHTML = FOLD_ICON + '<span class="lbl"></span>';
    btn.addEventListener('click', () => { const f = window.afGanttSettings()?.fold; if (f) window.afGanttSettings({ fold: { on: !f.on } }); });
    wk = document.createElement('label'); wk.className = 'v2f-gt-foldwk';
    wk.innerHTML = '<span class="a"></span><input type="number" min="1" max="52" step="1" inputmode="numeric"><span class="b"></span>';
    const input = wk.querySelector('input');
    const apply = () => { const v = Math.round(+input.value); if (Number.isFinite(v) && v >= 1 && v <= 52) window.afGanttSettings({ fold: { weeks: v } }); else input.value = window.afGanttSettings()?.fold.weeks ?? 4; };
    input.addEventListener('change', apply);
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); apply(); input.blur(); } });
    seg.after(btn, wk);
  }
  const f = window.afGanttSettings?.()?.fold, on = !!f?.on;
  if (btn.getAttribute('aria-pressed') !== String(on)) btn.setAttribute('aria-pressed', String(on));
  const label = tr('收折空白期', 'Fold empty periods'), sp = btn.querySelector('.lbl');
  if (sp.textContent !== label) sp.textContent = label;
  const tip = on ? tr('收折空白期：已開啟（再按一次關閉）', 'Fold empty periods: on (press again to turn off)') : tr('收折空白期：連續沒有任務的期間收成斷軸', 'Fold empty periods: periods with no task become a narrow break');
  if (btn.dataset.tip !== tip) btn.dataset.tip = tip;
  if (wk.hidden !== !on) wk.hidden = !on;
  const [pa, pb] = [tr('至少', 'at least'), tr('週', 'weeks')], input = wk.querySelector('input');
  if (wk.querySelector('.a').textContent !== pa) wk.querySelector('.a').textContent = pa;
  if (wk.querySelector('.b').textContent !== pb) wk.querySelector('.b').textContent = pb;
  const al = tr('收折門檻（週）', 'Fold threshold (weeks)'); if (input.getAttribute('aria-label') !== al) input.setAttribute('aria-label', al);
  if (document.activeElement !== input && f && input.value !== String(f.weeks)) input.value = f.weeks;
}
{
  const css = document.createElement('style');
  css.textContent = `.af2-cmdbar .v2f-gt-foldbtn,.af2-cmdbar .v2f-gt-foldwk{display:none!important}
html[data-af-gantt] .af2-cmdbar .v2f-gt-foldbtn{display:inline-flex!important}
html[data-af-gantt] .af2-cmdbar .v2f-gt-foldwk:not([hidden]){display:inline-flex!important;align-items:center;gap:5px;font-size:13px;color:#4F6175;margin:0 6px;white-space:nowrap}
.af2-cmdbar .v2f-gt-foldwk input{width:52px;height:28px;font-size:14px;padding:0 6px;border:1px solid #C9D2DB;border-radius:6px;background:#fff;color:#14202C}
.v2f-gantt .v2f-gt-fold:hover rect{fill:#E6ECF3}`;
  document.head.append(css);
}
{
  let q = 0; const queue = () => { if (!q) q = requestAnimationFrame(() => { q = 0; gtFoldTools(); }); };
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('af-gantt-settings', queue);
  document.addEventListener('af-schedule-view', queue);
  queue();
}
window.afGanttFold = { folds: () => GT.geo?.folds || [], toggle: gtToggleFold, map: gtMap };
