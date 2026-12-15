// Builds docs/code-map.html from docs/code-map.data.json: lays the nodes out in their clusters and writes the result
// into the page's `const DATA = …;` line. Run after editing the data: node tools/code-map.mjs  (--check: only compare)
// Layout (as the first map was drawn): clusters sit in rows (cluster.row), 30 apart, rows 36 apart; a cluster holds its
// nodes in a grid of cluster.cols columns (default 2), nodes 158 wide and 178 × 84 apart, 20 / 44 from the cluster's corner.
import fs from 'node:fs';

const DATA = 'docs/code-map.data.json', PAGE = 'docs/code-map.html';
const COL = 178, ROW = 84, NODE_W = 158, NODE_H = 52, PAD_X = 20, PAD_TOP = 44, PAD_BOTTOM = 22, GAP_X = 30, GAP_Y = 36, EDGE = 24;

export function layout(data) {
  const out = structuredClone(data);
  const nodesOf = key => out.nodes.filter(n => n.cluster === key);
  const rows = [...new Set(out.clusters.map(c => c.row))].sort((a, b) => a - b);
  let y = EDGE, width = 0;
  for (const r of rows) {
    let x = EDGE, bottom = y;
    for (const c of out.clusters.filter(c => c.row === r)) {
      const cols = c.cols || 2, n = nodesOf(c.key), lines = Math.max(1, Math.ceil(n.length / cols));
      Object.assign(c, { x, y, w: PAD_X + (cols - 1) * COL + NODE_W + 12, h: PAD_TOP + (lines - 1) * ROW + NODE_H + PAD_BOTTOM });
      n.forEach((node, i) => Object.assign(node, { x: x + PAD_X + (i % cols) * COL, y: y + PAD_TOP + Math.floor(i / cols) * ROW }));
      x += c.w + GAP_X; width = Math.max(width, c.x + c.w); bottom = Math.max(bottom, y + c.h);
    }
    y = bottom + GAP_Y;
  }
  for (const c of out.clusters) { delete c.row; delete c.cols; }
  for (const n of out.nodes) delete n.cluster;
  out.walkthroughs ??= [];
  out.viewBox = `0 0 ${width + EDGE} ${y - GAP_Y + EDGE}`;
  return out;
}

const page = fs.readFileSync(PAGE, 'utf8');
const line = `    const DATA = ${JSON.stringify(layout(JSON.parse(fs.readFileSync(DATA, 'utf8'))))};`;
const next = page.replace(/^ {4}const DATA = .*;$/m, () => line);
if (process.argv.includes('--check')) {
  if (next !== page) { console.error(`${PAGE} is out of date: run node tools/code-map.mjs`); process.exit(1); }
  console.log('code-map: up to date');
} else {
  fs.writeFileSync(PAGE, next);
  console.log(`code-map: ${PAGE} written`);
}
