// v2-fix O2: turn `const CAP=TARGET;TARGET=function(...){… CAP(…) …}` wrappers into named post steps
// `<list>.push(function name(__r,...){… __r …})`. Prints JSON {line: newText}; the caller writes the lines.
// Usage: TARGET=drawEdges LIST=afDrawPost node scripts/audit/flatten-wrappers.mjs <file> <line>:post:<stepName> …
// Only for wrappers that sit on one line (check with node scripts/audit/statements.mjs: no parse error);
// a wrapper that continues on the next lines must be rewritten by hand.
import fs from 'node:fs';
import ts from 'typescript';
const [file, ...lines] = process.argv.slice(2);
const TARGET = process.env.TARGET || 'drawEdges', LIST = process.env.LIST || 'afDrawPost';
const L = fs.readFileSync(file, 'utf8').split('\n');
const out = {};
for (const spec of lines) {
  const [nStr, kind, name] = spec.split(':'); const n = +nStr, text = L[n - 1];
  const src = ts.createSourceFile('l.js', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  let cap = null, fn = null, capStmt = null, setStmt = null;
  const visit = node => {
    if (ts.isVariableStatement(node)) for (const d of node.declarationList.declarations) if (d.initializer && d.initializer.getText(src) === TARGET) { cap = d.name.getText(src); capStmt = node; }
    if (ts.isExpressionStatement(node) && ts.isBinaryExpression(node.expression) && node.expression.left.getText(src) === TARGET && ts.isFunctionExpression(node.expression.right)) { fn = node.expression.right; setStmt = node; }
    ts.forEachChild(node, visit);
  };
  visit(src);
  if (!cap || !fn) throw Error('no wrapper on line ' + n);
  const params = fn.parameters.map(p => p.getText(src)).join(',');
  let body = fn.body.getText(src).slice(1, -1); // without braces
  const calls = [cap + '(...args)', cap + '(...a)', cap + '()', cap + '.apply(this,arguments)'];
  const call = calls.find(c => body.includes(c)); if (!call) throw Error('no inner call on line ' + n);
  let replacement;
  if (kind === 'post') {
    const parts = body.split(call); if (parts.length !== 2) throw Error('call count ' + n);
    replacement = `${LIST}.push(function ${name}(__r${params ? ',' + params : ''}){${parts[0]}__r${parts[1]}})`;
  } else throw Error('kind ' + kind);
  // replace "capStmt setStmt" (adjacent) with the push call, keep the rest of the line
  const s0 = capStmt.getStart(src), s1 = setStmt.getEnd();
  out[n] = text.slice(0, s0) + replacement + ';' + text.slice(s1);
}
console.log(JSON.stringify(out));
