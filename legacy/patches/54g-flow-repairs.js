/**
 * @patch FQ7
 * @title 流程圖開檔：缺少連線清單不再清空整張流程圖；重複或過長的 id 改產生新 id；座標夾在範圍內；每一處修補或略過都計入「已自動修補 N 處」
 * @layer engine
 */
/* FQ7 (flowchart audit 2026-12-14, as PQ11): opening a file cleaned the flowchart silently in the shell (Pf, L5734),
 * and some of it went wrong:
 * - a flowchart without an edges list (or with edges: null) threw in Pf and was replaced by an empty chart, although
 *   its steps were fine; the same for a .flow.json (EX2);
 * - x: 1e15 stayed (the export preview read 2000000000000416 × … px; 1e308 drew nothing);
 * - duplicate step, link and column ids stayed and were saved again (steps with one id move and delete together, FQ4);
 * - an id longer than 80 characters was cut for the step but not for its links, so every link to it vanished;
 * - steps past the 500th, links past the 1000th, columns past the 12th, unknown step types, links to a missing step or
 *   to their own step were dropped, and text was cut, with only 「已開啟 1 張設計。」.
 * afFlowClean now cleans the flowchart before Pf with Pf's own rules, so Pf finds nothing left to change, and counts
 * every value it replaces, cuts or clamps (fixed) and every item it drops (skipped):
 * - a missing or non-list nodes / edges / lanes becomes an empty list;
 * - ids are cut to 80 characters with the links that use them; a duplicate or missing id gets a new one, and links
 *   and steps that named a duplicate follow the first one that had it;
 * - a step's column that is not in the chart is dropped without counting (a step pasted from another chart keeps one);
 * - x and y are numbers within ±999990; w and h within Pf's range (only when given); colours, widths and sides Pf
 *   would drop are dropped here; text, labels and titles are cut (afCut keeps emoji whole) to Pf's lengths.
 * Opening a file (L556, L557) adds the count to afRepairs, so the notice reads 「已自動修補 N 處不正確的資料」. */
const AF_FLOW_TYPES = { terminator: [140, 40], process: [160, 60], decision: [160, 100], io: [180, 60], subprocess: [180, 60], document: [160, 80], delay: [140, 60], connector: [40, 40], image: [240, 160], note: [180, 60] };
const AF_FLOW_NODE_COLORS = new Set(['auto', 'slate', 'teal', 'blue', 'amber', 'rose', 'violet']);
const AF_FLOW_LINE_COLORS = new Set(['slate', 'blue', 'teal', 'amber', 'rose', 'ink']), AF_FLOW_WIDTHS = new Set(['thin', 'normal', 'bold']);
function afFlowClean(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { flow: raw, fixed: 0, skipped: 0 };
  let fixed = 0, skipped = 0;
  const list = (v, must) => { if (Array.isArray(v)) return v; if (v !== undefined || must) fixed++; return []; };   // lanes may be missing (older files)
  const cut = (v, n) => { if (v == null) return v; if (typeof v !== 'string') { fixed++; return String(v); } const s = afCut(v, n); if (s !== v) fixed++; return s; };
  const num = (v, lo, hi) => { const n = Number(v); if (!Number.isFinite(n)) { fixed++; return 0; } const c = Math.max(lo, Math.min(hi, n)); if (c !== n || typeof v !== 'number') fixed++; return c; };
  const size = (v, lo, hi) => { if (v == null || v === '') return v; const n = Number(v); if (!Number.isFinite(n) || n <= 0) { fixed++; return undefined; } const c = Math.max(lo, Math.min(hi, n)); if (c !== n || typeof v !== 'number') fixed++; return c; };
  // ids: cut to 80, unique within their kind; old id → the first item that had it
  const ids = (items, prefix) => {
    const seen = new Set(), first = new Map(); let k = 0;
    const fresh = () => { let id; do id = prefix + 'r' + (++k).toString(36); while (seen.has(id)); return id; };
    for (const o of items) {
      const was = typeof o.id === 'string' || typeof o.id === 'number' ? String(o.id) : null;
      let id = was == null ? null : afCut(was, 80);
      if (id !== o.id) fixed++;
      if (!id || seen.has(id)) { if (id) fixed++; id = fresh(); }
      seen.add(id);
      if (was != null) { if (!first.has(was)) first.set(was, id); const c = afCut(was, 80); if (!first.has(c)) first.set(c, id); }
      o.id = id;
    }
    return first;
  };
  const out = { ...raw };
  // columns
  let lanes = list(raw.lanes).filter(l => l && typeof l === 'object' && !Array.isArray(l) || (skipped++, false)).map(l => ({ ...l }));
  if (lanes.length > 12) { skipped += lanes.length - 12; lanes = lanes.slice(0, 12); }
  const laneId = ids(lanes, 'l');
  for (const l of lanes) { l.title = cut(l.title, 40); const w = size(l.w, 140, 800); if (w === undefined) delete l.w; else l.w = w; }
  if (raw.lanes !== undefined || lanes.length) out.lanes = lanes;
  // steps
  let nodes = list(raw.nodes, true).filter(n => n && typeof n === 'object' && AF_FLOW_TYPES[n.type] || (skipped++, false)).map(n => ({ ...n }));
  if (nodes.length > 500) { skipped += nodes.length - 500; nodes = nodes.slice(0, 500); }
  const nodeId = ids(nodes, 'n');
  for (const n of nodes) {
    const img = n.type === 'image';
    n.text = cut(n.text, 300); n.alt = cut(n.alt, 200);
    n.x = num(n.x ?? 0, -999990, 999990); n.y = num(n.y ?? 0, -999990, 999990);
    for (const [k, hi] of [['w', img ? 1600 : 800], ['h', img ? 1600 : 600]]) { const v = size(n[k], k === 'w' ? 30 : 20, hi); if (v === undefined) delete n[k]; else n[k] = v; }
    if (n.color != null && !AF_FLOW_NODE_COLORS.has(n.color)) { fixed++; n.color = null; }
    // a column that is not in the chart is dropped quietly: a step pasted from another chart keeps one, and saving it is normal
    if (n.lane != null) { if (typeof n.lane !== 'string') { fixed++; n.lane = null; } else n.lane = laneId.get(n.lane) || null; }
  }
  // links
  let edges = list(raw.edges, true).filter(e => e && typeof e === 'object' && !Array.isArray(e) || (skipped++, false)).map(e => ({ ...e }));
  edges = edges.filter(e => {
    const from = nodeId.get(String(e.from)), to = nodeId.get(String(e.to));
    if (!from || !to || from === to) { skipped++; return false; }
    if (from !== e.from || to !== e.to) fixed++;
    e.from = from; e.to = to; return true;
  });
  if (edges.length > 1000) { skipped += edges.length - 1000; edges = edges.slice(0, 1000); }
  ids(edges, 'e');
  for (const e of edges) {
    if (e.label != null) { const l = cut(e.label, 60); e.label = l; }
    if (e.color != null && !AF_FLOW_LINE_COLORS.has(e.color)) { fixed++; e.color = null; }
    if (e.width != null && !AF_FLOW_WIDTHS.has(e.width)) { fixed++; e.width = null; }
    for (const s of ['fromSide', 'toSide']) if (e[s] != null && !['t', 'r', 'b', 'l'].includes(e[s])) { fixed++; e[s] = null; }
  }
  out.nodes = nodes; out.edges = edges;
  if (raw.title != null) out.title = cut(raw.title, 80);
  return { flow: out, fixed, skipped };
}
/** Opening a file: the flowchart of a design, cleaned, its repairs counted in afRepairs. */
function afFlowOpen(diagram) {
  if (!diagram || typeof diagram !== 'object' || diagram.flowchart == null) return diagram;
  const r = afFlowClean(diagram.flowchart);
  afRepairs += r.fixed + r.skipped;
  return { ...diagram, flowchart: r.flow };
}
window.afFlowClean = afFlowClean;
window.afFlowOpen = afFlowOpen;   // called by the engine (L556, L557): the patches run in one function scope
