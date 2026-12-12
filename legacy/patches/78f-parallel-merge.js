/**
 * @patch AX6
 * @title 同一對方塊之間有 3 條以上同類平行線時，圖面檢查提示「可合併成一條」，按「合併」變成一條線並設定線數（一個復原步驟）
 * @layer engine
 */
// AX6 (user 2026-12-12 chose option (a) in docs/arch-design-directions.md): the car template runs 4 unnamed power
// wires from PMIC to the LCD panel; they take room and say nothing more than "4 rails". With nothing selected,
// the diagram check (patch N8) lists every pair of blocks joined by 3 or more wires of one kind; 「合併」 keeps the
// first wire, gives it the total line count (the multi-line mark, patch W2) and the wires' names joined with
// "/" (left off, and shown in the notice, when it does not fit the wire), removes the other wires, and removes the pins only those wires used (otherwise the power check would list
// them as pins without a wire). One undo step.
function parallelGroups() {
  if (isSchedule()) return [];
  const groups = new Map();
  for (const e of model.edges) {
    if (!e.a?.node || !e.b?.node || !e.a.port || !e.b.port || e.a.node === e.b.node) continue;
    const key = [e.a.node, e.b.node].sort().join('|') + '|' + (e.kind || 'signal');
    if (!groups.has(key)) groups.set(key, []); groups.get(key).push(e);
  }
  return [...groups.values()].filter((g) => g.length >= 3);
}
function mergeParallel(ids) {
  const es = ids.map((id) => model.edges.find((e) => e.id === id)).filter(Boolean);
  if (es.length < 2) return false;
  const [keep, ...rest] = es, lines = es.reduce((n, e) => n + wireLines(e), 0);
  const names = [...new Set(es.map((e) => (e.name || '').trim()).filter(Boolean))];
  if (names.length) keep.name = names.join('/');
  keep.afLines = Math.min(99, lines);
  const gone = new Set(rest.map((e) => e.id));
  model.edges = model.edges.filter((e) => !gone.has(e.id));
  const used = new Set(model.edges.flatMap((e) => [e.a, e.b]).filter((r) => r.node && r.port).map((r) => r.node + '/' + r.port));
  let pins = 0;
  for (const e of rest) for (const r of [e.a, e.b]) {
    const n = model.nodes.find((x) => x.id === r.node); if (!n || used.has(r.node + '/' + r.port)) continue;
    const before = n.ports.length; n.ports = n.ports.filter((p) => p.id !== r.port); pins += before - n.ports.length;
  }
  selection = { type: 'edge', id: keep.id };
  render();
  // a joined name that does not fit the wire (it would sit on the blocks, AX3) is left off; the notice keeps it
  let dropped = '';
  if (names.length > 1 && window.afLabelAvoid?.covered().includes(keep.id)) { dropped = keep.name; delete keep.name; render(); }
  commit(); inspector();
  notify(tr(`已合併 ${es.length} 條線為一條（線數 ${keep.afLines}）`, `Merged ${es.length} wires into one (${keep.afLines} lines)`) + (pins ? tr(`，移除不再使用的 ${pins} 個接腳`, `; removed ${pins} pins no longer used`) : '')
    + (dropped ? tr(`；名稱「${dropped}」放不下，沒有填入`, `; the name "${dropped}" did not fit and was left off`) : '') + tr('。可復原。', '. Undo available.'));
  return true;
}
/** Diagram check group (patch N8): one item per pair of blocks, with the 「合併」 action. */
function parallelIssues(nm) {
  return parallelGroups().map((g) => {
    const a = model.nodes.find((n) => n.id === g[0].a.node), b = model.nodes.find((n) => n.id === g[0].b.node);
    return { sel: { type: 'edge', id: g[0].id }, text: nm(a) + ' → ' + nm(b) + ' ×' + g.reduce((n, e) => n + wireLines(e), 0), act: { label: tr('合併', 'Merge'), title: tr('合併成一條線並設定線數（可復原）', 'Merge into one wire with a line count (undo available)'), run: () => mergeParallel(g.map((e) => e.id)) } };
  });
}
window.afParallel = { groups: () => parallelGroups().map((g) => g.map((e) => e.id)), merge: mergeParallel, issues: parallelIssues };
