#!/usr/bin/env node
// Dead-code candidates from a coverage run: `AF_COVERAGE=/tmp/cov npm run v2:check`, then
// `node tools/coverage-report.mjs /tmp/cov [--all] [--out report.md]`.
// Every function in the engine's inline scripts (legacy/app.<locale>.html) that no unit or E2E page ever ran, with its
// line, size and how often its name appears elsewhere in the file (0 = nothing refers to it: dead for sure; more =
// only reachable through paths the tests do not take, or dead behind a condition: read it before deleting). Nested
// functions of a function that never ran are folded into it. Without --all the React shell bundle and vendor scripts
// (scripts over 400 kB) are left out. --layers lists instead every name defined more than once (function declaration,
// `name=function`, `window.name=function`) with each definition's line and whether it ran: an early definition that
// never ran while a later one did is usually a layer the later one replaced (dead unless the later one calls it).
import fs from 'node:fs';
import path from 'node:path';
import { parseAst } from 'rollup/parseAst';

const args = process.argv.slice(2), dir = args.find(a => !a.startsWith('--')), all = args.includes('--all'), layers = args.includes('--layers');
const outArg = args.indexOf('--out'), outFile = outArg >= 0 ? args[outArg + 1] : null;
if (!dir || !fs.existsSync(dir)) { console.error('usage: node tools/coverage-report.mjs <AF_COVERAGE dir> [--all] [--out file.md]'); process.exit(2); }

const docs = Object.fromEntries(['zh-Hant', 'en'].map(l => [l, fs.readFileSync(`legacy/app.${l}.html`, 'utf8')]));
const lineAt = (text, offset) => { let n = 1; for (let i = text.indexOf('\n'); i >= 0 && i < offset; i = text.indexOf('\n', i + 1)) n++; return n; };

// scripts: "locale:offset" → { locale, offset, source, ran:Set(end offsets), runs }
const scripts = new Map(), unknown = new Set();
let pages = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  pages++;
  for (const s of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) {
    const srcFile = path.join(dir, 'src', s.hash + '.js');
    if (!fs.existsSync(srcFile)) continue;
    let key = null;
    for (const [locale, doc] of Object.entries(docs)) {
      const cached = [...scripts.values()].find(x => x.hash === s.hash && x.locale === locale);
      if (cached) { key = cached.key; break; }
      const source = fs.readFileSync(srcFile, 'utf8'), offset = doc.indexOf(source);
      if (offset >= 0) { key = locale + ':' + offset; if (!scripts.has(key)) scripts.set(key, { key, hash: s.hash, locale, offset, source, ran: new Set(), runs: 0 }); break; }
    }
    if (!key) { unknown.add(s.hash); continue; }
    const rec = scripts.get(key); rec.runs++;
    for (const r of s.ran) rec.ran.add(Number(r.split(':')[1]));
  }
}

// functions of one script, with a readable name and the outermost function that never ran
function functionsOf(source) {
  const ast = parseAst(source), out = [];
  const nameOf = (node, parent) => {
    if (node.id?.name) return node.id.name;
    if (parent?.type === 'VariableDeclarator' && parent.id?.name) return parent.id.name;
    if (parent?.type === 'AssignmentExpression') { const l = parent.left; return l.name || (l.type === 'MemberExpression' ? source.slice(l.start, l.end) : null); }
    if (parent?.type === 'Property' || parent?.type === 'MethodDefinition') return source.slice(parent.key.start, parent.key.end);
    if (parent?.type === 'CallExpression') { const c = parent.callee; return '(arg of ' + source.slice(c.start, Math.min(c.end, c.start + 40)) + ')'; }
    return null;
  };
  const walk = (node, parent) => {
    if (!node || typeof node.type !== 'string') return;
    if (/Function(Declaration|Expression)$|ArrowFunctionExpression/.test(node.type)) out.push({ start: node.start, end: node.end, name: nameOf(node, parent) || '(anonymous)', def: node.type === 'FunctionDeclaration' || parent?.type === 'VariableDeclarator' || parent?.type === 'AssignmentExpression' });
    for (const k in node) {
      if (k === 'parent') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach(c => c && typeof c === 'object' && walk(c, node));
      else if (v && typeof v === 'object' && typeof v.type === 'string') walk(v, node);
    }
  };
  walk(ast, null);
  return out.sort((a, b) => a.start - b.start || b.end - a.end);
}

// Per function: key = line + order among functions starting on that line (both locales have the same lines; columns
// differ where text is translated). A function counts as run if it ran in either locale.
const fnsByKey = new Map();
for (const s of scripts.values()) {
  if (!all && s.source.length > 400000) continue;
  const doc = docs[s.locale], perLine = new Map();
  for (const f of functionsOf(s.source)) {
    const at = s.offset + f.start, line = lineAt(doc, at), n = perLine.get(line) || 0; perLine.set(line, n + 1);
    const key = line + '#' + n, rec = fnsByKey.get(key) || { line, def: f.def, name: f.name, size: f.end - f.start, head: doc.slice(at, at + 90).replace(/\s+/g, ' '), ran: false, locales: [], doc };
    rec.ran ||= s.ran.has(f.end); rec.locales.push(s.locale);
    if (s.locale === 'zh-Hant') Object.assign(rec, { name: f.name, size: f.end - f.start, head: doc.slice(at, at + 90).replace(/\s+/g, ' '), doc });
    rec.end ??= {}; rec.end[s.locale] = s.offset + f.end; rec.start ??= {}; rec.start[s.locale] = at;
    fnsByKey.set(key, rec);
  }
}
if (layers) {
  const byName = new Map();
  for (const r of fnsByKey.values()) if (r.def) { const k = r.name.replace(/^window\./, ''); byName.set(k, [...(byName.get(k) || []), r]); }
  const rows = [...byName].filter(([, d]) => d.length > 1 && d.some(r => !r.ran) && d.some(r => r.ran)).sort((a, b) => a[1][0].line - b[1][0].line);
  const out = ['# Names defined more than once, some definitions never ran', '', '| name | definitions (line: ran?) |', '|---|---|',
    ...rows.map(([n, d]) => `| \`${n}\` | ${d.sort((a, b) => a.line - b.line).map(r => `${r.line}${r.ran ? '' : ' ✗'}`).join(', ')} |`)].join('\n');
  if (outFile) fs.writeFileSync(outFile, out + '\n'); else console.log(out);
  console.error(`${rows.length} names`);
  process.exit(0);
}
const list = [];
let until = { 'zh-Hant': -1, en: -1 };
for (const r of [...fnsByKey.values()].sort((a, b) => a.line - b.line || (a.start['zh-Hant'] ?? a.start.en) - (b.start['zh-Hant'] ?? b.start.en))) {
  const loc = r.start['zh-Hant'] != null ? 'zh-Hant' : 'en';
  if (r.start[loc] < until[loc]) continue;           // inside a function already reported
  if (r.ran) continue;
  until[loc] = r.end[loc];
  const bare = r.name.replace(/^.*\./, '').replace(/[()]/g, '');
  const refs = /^[A-Za-z_$][\w$]*$/.test(bare) ? (r.doc.match(new RegExp(`(?<![\\w$.])${bare.replace(/\$/g, '\\$')}(?![\\w$])`, 'g')) || []).length - 1 : null;
  list.push({ ...r, refs });
}

const md = [`# Coverage report (${pages} pages, ${scripts.size} engine scripts${unknown.size ? `, ${unknown.size} other scripts skipped` : ''})`, '',
  'Functions no test ever ran. refs = other occurrences of the name in the file (0: nothing refers to it).', '',
  '| line | function | chars | refs | starts with |', '|---|---|---|---|---|',
  ...list.map(r => `| ${r.line} | \`${r.name}\` | ${r.size} | ${r.refs ?? '–'} | \`${r.head.replace(/\|/g, '\\|').replace(/`/g, "'")}\` |`)].join('\n');
if (outFile) fs.writeFileSync(outFile, md + '\n'); else console.log(md);
console.error(`${list.length} functions never ran; ${list.filter(r => r.refs === 0).length} with no other reference`);
