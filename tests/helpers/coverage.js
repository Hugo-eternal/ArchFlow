// Optional V8 function coverage for the dead-code report (tools/coverage-report.mjs). Off unless AF_COVERAGE names a
// directory: `AF_COVERAGE=/tmp/cov npm run v2:check`. Each page writes one JSON file there: for every script, its hash
// and position in the document (Debugger.scriptParsed) and which functions ran (Profiler precise coverage, call counts).
// Script sources go to a cache next to it once per hash, so the report can map offsets to engine lines.
//
// Counters are taken every 250 ms and when the page closes (the last take may fail if the page is already gone), so a
// function that ran only in the last moments of a test can be missed: the report lists candidates, not proof.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIR = process.env.AF_COVERAGE || null;

export async function startCoverage(page) {
  if (!DIR) return async () => {};
  fs.mkdirSync(path.join(DIR, 'src'), { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const scripts = new Map(), ran = new Map(), file = path.join(DIR, crypto.randomUUID() + '.json');
  cdp.on('Debugger.scriptParsed', s => {
    if (s.length < 200) return;   // event handlers and evaluate() snippets
    scripts.set(s.scriptId, { hash: s.hash, line: s.startLine, column: s.startColumn, length: s.length, url: s.url });
    const src = path.join(DIR, 'src', s.hash + '.js');
    if (!fs.existsSync(src)) cdp.send('Debugger.getScriptSource', { scriptId: s.scriptId }).then(({ scriptSource }) => {
      if (!fs.existsSync(src)) { fs.writeFileSync(src + '.tmp' + process.pid, scriptSource); fs.renameSync(src + '.tmp' + process.pid, src); }
    }).catch(() => {});
  });
  await cdp.send('Debugger.enable');
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.startPreciseCoverage', { callCount: true, detailed: false });
  const take = async () => {
    const { result } = await cdp.send('Profiler.takePreciseCoverage');
    let changed = false;
    for (const s of result) {
      if (!scripts.has(s.scriptId)) continue;
      const set = ran.get(s.scriptId) || new Set();
      for (const f of s.functions) { const k = f.ranges[0].startOffset + ':' + f.ranges[0].endOffset; if (f.ranges[0].count > 0 && !set.has(k)) { set.add(k); changed = true; } }
      ran.set(s.scriptId, set);
    }
    if (changed) fs.writeFileSync(file, JSON.stringify([...scripts].map(([id, info]) => ({ ...info, ran: [...(ran.get(id) || [])] }))));
  };
  const timer = setInterval(() => take().catch(() => {}), 250);
  page.on('close', () => clearInterval(timer));
  return async () => { clearInterval(timer); await take().catch(() => {}); };
}
