/**
 * @patch PQ11
 * @title 上電時序：開檔時對時序資料的每一處修補都計入「已自動修補 N 處」；不合法或重複的列 id 改產生新 id（不再丟列）；顏色 #abc 展開；名稱預設依語系
 * @layer engine
 */
/* PQ11 (power-sequence audit 2026-12-14; user 2026-12-14: A, open as usual and say how much was repaired, as SQ37):
 * opening a file repaired the power sequence silently (the shell's cleaning, jf, counts nothing): negative or "abc"
 * times, 1e300, sources that do not exist, unknown kinds, a name that is not text (which became the English 「Row」
 * in the Chinese interface), colour #abc (replaced by the default, where SQ37 expands it to #aabbcc). Rows with an id
 * jf does not accept (「電源1」, a duplicate) or past the 200th were dropped, and the rows that waited on them moved to
 * t = 0. afSeqClean now does the same cleaning as jf before it, so jf finds nothing left to change, and counts:
 * - a row with an id that is not accepted or is a duplicate gets a new id; the conditions that pointed at the old id
 *   (when only one row had it) follow it;
 * - every value it replaces, cuts or clamps is one repair; rows past the 200th are dropped and each counts;
 * - a colour #abc is expanded to #aabbcc as afRepairColor does (SQ37), any other one that is not #rrggbb becomes the
 *   default; a missing name becomes 「未命名列」／"Unnamed row".
 * Opening a file (L556) adds the count to afRepairs (shown after opening); the editor's 匯入 uses it too (PQ2). */
const AF_SEQ_KINDS = new Set(['rail', 'signal', 'signalLow', 'pulse', 'data', 'clock']), AF_SEQ_ID = /^[\w.-]{1,80}$/, AF_SEQ_ROWS = 200;
function afSeqClean(raw) {
  let fixed = 0, skipped = 0;
  const str = (v, n, def = '') => { if (v == null || v === '') return def; if (typeof v !== 'string') { fixed++; return def; } const s = afCut(v, n); if (s !== v) fixed++; return s; };
  const num = (v, lo, hi) => { const n = Number(v); if (v === '' || v == null) return 0; if (!Number.isFinite(n)) { fixed++; return 0; } const c = Math.max(lo, Math.min(hi, n)); if (c !== n || typeof v !== 'number') fixed++; return c; };
  const src = Array.isArray(raw?.rails) ? raw.rails : [];
  if (raw && raw.rails !== undefined && !Array.isArray(raw.rails)) fixed++;
  const rows = src.slice(0, AF_SEQ_ROWS).filter(r => r && typeof r === 'object' || (skipped++, false));
  skipped += Math.max(0, src.length - AF_SEQ_ROWS);
  // ids: keep the accepted ones, give the others a new id; a reference follows a replaced id when only one row had it
  const seen = new Set(), moved = new Map(), counts = new Map();
  for (const r of rows) if (typeof r.id === 'string') counts.set(r.id, (counts.get(r.id) || 0) + 1);
  let n = 0; const fresh = () => { let id; do id = 'r' + Date.now().toString(36) + (n++).toString(36); while (seen.has(id) || counts.has(id)); return id; };
  const ids = rows.map(r => {
    if (typeof r.id === 'string' && AF_SEQ_ID.test(r.id) && !seen.has(r.id)) { seen.add(r.id); return r.id; }
    const id = fresh(); seen.add(id); fixed++;
    if (typeof r.id === 'string' && counts.get(r.id) === 1) moved.set(r.id, id);
    return id;
  });
  const ref = (v, self) => { if (v == null || v === '') return null; const id = moved.get(v) ?? v; if (typeof id === 'string' && (seen.has(id) || id === self)) return id; fixed++; return null; };
  const cond = (c, self) => {
    if (c != null && typeof c !== 'object') fixed++;
    c = c && typeof c === 'object' ? c : {};
    const o = { after: ref(c.after, null), edge: c.edge === 'start' ? 'start' : 'end', delay: num(c.delay, 0, 1e7), ramp: num(c.ramp, 0, 1e7) };
    if (o.after === self) { o.after = null; fixed++; }
    if (c.edge !== undefined && c.edge !== 'start' && c.edge !== 'end') fixed++;
    if (c.label) o.label = str(c.label, 40);
    if (c.lx) o.lx = num(c.lx, -5000, 5000);
    if (c.ly) o.ly = num(c.ly, -5000, 5000);
    if (c.hideLabel) o.hideLabel = true;
    if (c.hold === 'H' || c.hold === 'L') o.hold = c.hold; else if (c.hold) fixed++;
    return o;
  };
  const rails = rows.map((r, i) => {
    const id = ids[i];
    const kind = AF_SEQ_KINDS.has(r.kind) ? r.kind : (fixed++, 'rail');
    let name = typeof r.name === 'string' ? afCut(r.name, 100) : '';
    if (name !== r.name || !name) fixed++;
    name ||= tr('未命名列', 'Unnamed row');
    const v = r.v === '' || r.v == null ? '' : num(r.v, -1e4, 1e4);
    const color = /^#[0-9a-f]{6}$/i.test(r.color) ? r.color : (fixed++, /^#[0-9a-f]{3}$/i.test(r.color) ? '#' + [...r.color.slice(1)].map(c => c + c).join('') : '#2B5C8A');
    const out = { id, name, kind, v, color, note: str(r.note, 500), on: cond(r.on, id), off: cond(r.off, id) };
    if (r.hidden) out.hidden = true;
    if (typeof r.tk === 'string') out.tk = str(r.tk, 60);
    const f = r.on?.fall;
    if (kind === 'pulse' && f && typeof f === 'object') {
      out.on.fall = { after: f.after === r.id || f.after === id ? id : ref(f.after, id), edge: f.edge === 'start' ? 'start' : 'end', delay: num(f.delay, 0, 1e7), maybe: f.maybe !== false, label: str(f.label, 40) };
      if (f.lx) out.on.fall.lx = num(f.lx, -5000, 5000);
      if (f.ly) out.on.fall.ly = num(f.ly, -5000, 5000);
      if (f.hideLabel) out.on.fall.hideLabel = true;
    } else if (f) fixed++;
    return out;
  });
  const seq = { name: str(raw?.name, 100), rails };
  if (typeof raw?.tk === 'string') seq.tk = str(raw.tk, 40);
  return { seq, fixed, skipped };
}
/** Opening a file: the sequence of a design, cleaned, its repairs counted in afRepairs. */
function afSeqOpen(diagram) {
  if (!diagram || typeof diagram !== 'object' || diagram.sequence == null) return diagram;
  const r = afSeqClean(diagram.sequence);
  afRepairs += r.fixed + r.skipped;
  return { ...diagram, sequence: r.seq };
}
window.afSeqClean = afSeqClean;
window.afSeqOpen = afSeqOpen;   // called by the engine (L556): the patches run in one function scope
