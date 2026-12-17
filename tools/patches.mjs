#!/usr/bin/env node
// v2-fix patch build: the <script id="v2-fix"> block at the end of legacy/app.zh-Hant.html and
// legacy/app.en.html is GENERATED from legacy/patches/*.js (file name order). Edit the patch files,
// never the block in the HTML. Each file starts with a header:
//
//   /**
//    * @patch S1                     id (plan item); unique
//    * @title 多選時殼層標題…           one line, what it does
//    * @layer shell                  shell (changes the React shell, which has no source) | engine
//    * @anchor editor .af2-insp-title   shell element the patch depends on; state: start | editor | selected | menu | keys | tool
//    * @embed NAME legacy/tools/x.html  optional: a built-in tool's page, stored as text in an inert
//                                        <script type="text/plain" data-af-embed="NAME"> and read with afLoadEmbed('NAME')
//    */
//
// The files share one scope (one IIFE), in file order; 00-core.js holds the shared helpers.
// The header data also becomes window.afPatches.list() at runtime, and docs/patches.md.
//
// Usage: node tools/patches.mjs           write the block into both HTML files and docs/patches.md
//        node tools/patches.mjs --check   exit 1 if the HTML blocks or docs/patches.md are out of date
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const dir = path.join(root, 'legacy/patches');
const HTML = ['legacy/app.zh-Hant.html', 'legacy/app.en.html'];
const EMBED_OPEN = '<!-- v2-fix-embeds -->';
const OPEN = '<script id="v2-fix">', CLOSE = '</script></body></html>';
const STATES = ['start', 'editor', 'tips', 'selected', 'menu', 'keys', 'tool', 'schedule', 'task', 'sequence', 'flow'];   // SQ40: schedule (a schedule open, nothing selected) and task (a schedule task selected); PQ35: sequence (a power sequence open, its editor frame inserted); FQ33: flow (a flowchart open, its editor frame inserted)

export function readPatches() {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
  const ids = new Set();
  return files.map(file => {
    const src = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\s+$/, '');
    const head = /^\/\*\*([\s\S]*?)\*\//.exec(src);
    if (!head) throw Error(`${file}: missing /** @patch … */ header`);
    const tag = (name) => [...head[1].matchAll(new RegExp(`@${name}\\s+(.+)`, 'g'))].map(m => m[1].trim());
    const embeds = tag('embed').map(e => { const [name, rel] = e.split(/\s+/); if (!/^[A-Z_][A-Z0-9_]*$/.test(name || '') || !rel) throw Error(`${file}: @embed needs NAME path`); const fp = path.join(root, rel); if (!fs.existsSync(fp)) throw Error(`${file}: @embed file not found: ${rel}`); return { name, rel, text: fs.readFileSync(fp, 'utf8') }; });
    const meta = { file, id: tag('patch')[0], title: tag('title')[0], layer: tag('layer')[0], anchors: tag('anchor').map(a => { const [when, ...sel] = a.split(/\s+/); return { when, selector: sel.join(' ') }; }) };
    if (!meta.id || !meta.title) throw Error(`${file}: @patch and @title are required`);
    if (!['shell', 'engine'].includes(meta.layer)) throw Error(`${file}: @layer must be shell or engine`);
    if (ids.has(meta.id)) throw Error(`${file}: duplicate @patch ${meta.id}`);
    ids.add(meta.id);
    for (const a of meta.anchors) if (!STATES.includes(a.when) || !a.selector) throw Error(`${file}: @anchor needs a state (${STATES.join('|')}) and a selector`);
    if (meta.layer === 'shell' && !meta.anchors.length) throw Error(`${file}: a shell patch must list the shell elements it depends on (@anchor)`);
    if (/<\/script/i.test(src)) throw Error(`${file}: must not contain </script`);
    return { ...meta, src, embeds };
  });
}

/** AV1: text of an inert <script type="text/plain">: "</script" and "<!--" (after any backslashes) get one more
 *  backslash after "<", so the block cannot end early; afLoadEmbed removes exactly one. */
export function embedEscape(text) { return text.replace(/<(\\*)(\/script|!--)/gi, '<$1\\$2'); }
export function embedUnescape(text) { return text.replace(/<(\\*)\\(\/script|!--)/gi, '<$1$2'); }

export function buildBlock(patches) {
  const list = patches.map(({ src, embeds, ...m }) => ({ ...m, ...(embeds.length ? { embeds: embeds.map(e => e.rel) } : {}) }));
  const embedMap = new Map();
  for (const p of patches) for (const e of p.embeds) if (!embedMap.has(e.name)) embedMap.set(e.name, e);
  // AV1: the pages are stored as readable text in inert <script type="text/plain"> blocks (not parsed as JavaScript at
  // startup, as OPT3 wanted), no longer gzip + base64 decoded with atob/DecompressionStream: the company antivirus
  // blocked that as packed script (Scr.Malscript!gen). "</script" and "<!--" get one more backslash after "<"
  // (embedEscape), afLoadEmbed takes it away again.
  const embedTags = [...embedMap.values()].map(e => {
    if (/[\r\0]/.test(e.text)) throw Error(`${e.rel}: carriage return or NUL character (the HTML parser would change it)`);
    return `<script type="text/plain" data-af-embed="${e.name}">${embedEscape(e.text)}</script>`;
  }).join('\n');
  const embedHelper =
    'const afEmbedCache={};const afEmbedNames=' + JSON.stringify([...embedMap.keys()]) + ';\n' +
    'function afLoadEmbed(name){if(typeof afEmbedCache[name]!=="string"){const el=document.querySelector(\'script[type="text/plain"][data-af-embed="\'+name+\'"]\');if(!el)return Promise.resolve("");afEmbedCache[name]=el.textContent.replace(/<(\\\\*)\\\\(\\/script|!--)/gi,"<$1$2");}return Promise.resolve(afEmbedCache[name]);}\n' +
    'window.afEmbeds={names:()=>afEmbedNames.slice(),loaded:()=>Object.keys(afEmbedCache).filter(k=>typeof afEmbedCache[k]==="string"),get:n=>typeof afEmbedCache[n]==="string"?afEmbedCache[n]:null,load:afLoadEmbed};\n';
  return (embedTags ? EMBED_OPEN + '\n' + embedTags + '\n' : '') + OPEN + '(()=>{\n' +
    '/* GENERATED by tools/patches.mjs from legacy/patches/*.js: edit those files, not this block (npm run v2:check fails when they differ). */\n' +
    'const afPatchList=' + JSON.stringify(list) + ';\n' +
    'window.afPatches={list:()=>afPatchList.map(p=>({...p,anchors:p.anchors.map(a=>({...a}))})),missing:(when)=>afPatchList.flatMap(p=>p.anchors.filter(a=>(!when||a.when===when)&&!document.querySelector(a.selector)).map(a=>({patch:p.id,...a})))};\n' +
    embedHelper +
    patches.map(p => `// ── ${p.file} ──\n${p.src}`).join('\n') +
    // VS18: set only when every file ran to the end. The files share one scope, so an error thrown while one starts
    // skips all later files (VS17); patch-anchors.spec.js checks this flag, also after a language switch.
    '\nwindow.afPatches.loaded=true;\n})();' + CLOSE;
}

export function buildDocs(patches) {
  const rows = patches.map(p => `| ${p.id} | ${p.layer === 'shell' ? '殼層' : '引擎'} | ${p.title} | \`legacy/patches/${p.file}\` | ${p.anchors.map(a => `${a.when}: \`${a.selector}\``).join('<br>') || '—'} |`);
  return `# v2-fix 補丁清單（自動產生）\n\n由 \`node tools/patches.mjs\` 依 \`legacy/patches/*.js\` 的檔頭產生，請勿手動修改。規則見 \`CLAUDE.md\`「補丁管理」。\n\n` +
    `- **引擎**補丁：新增或修改引擎行為，放在檔尾是為了不移動其他行號。\n- **殼層**補丁：React 殼層沒有原始碼，只能在它畫好之後調整；每個都列出依賴的殼層元素（anchor），E2E \`tests/legacy/e2e/patch-anchors.spec.js\` 會在各狀態檢查它們都還在，殼層更新後哪個補丁失效會直接報出來。\n\n` +
    `| 編號 | 類型 | 內容 | 檔案 | 依賴的殼層元素（狀態: 選擇器） |\n|---|---|---|---|---|\n${rows.join('\n')}\n`;
}

function replaceBlock(html, block, file) {
  let i = html.lastIndexOf(EMBED_OPEN);
  if (i < 0) i = html.lastIndexOf(OPEN);
  const j = html.lastIndexOf(CLOSE);
  if (i < 0 || j < i) throw Error(`${file}: no ${OPEN} … ${CLOSE} at the end`);
  return html.slice(0, i) + block + html.slice(j + CLOSE.length);
}

function main() {
  const check = process.argv.includes('--check');
  const patches = readPatches(), block = buildBlock(patches), docs = buildDocs(patches);
  // a syntax error in one patch stops every patch (they share one script): compile the block here, so it shows up in
  // seconds with the file name instead of as an app that never finishes loading in the tests
  const codeStart = block.indexOf(OPEN);
  const code = block.slice(codeStart + OPEN.length, block.length - CLOSE.length);
  try { new vm.Script(code, { filename: 'v2-fix-block.js' }); } catch (e) {
    const line = +(/v2-fix-block\.js:(\d+)/.exec(e.stack || '')?.[1] || 0), lines = code.split('\n');
    let file = '?'; for (let i = Math.min(line, lines.length) - 1; i >= 0; i--) { const m = /^\/\/ ── (.+) ──$/.exec(lines[i]); if (m) { file = m[1]; break; } }
    console.error(`patches: syntax error in legacy/patches/${file}: ${e.message}`); return 1;
  }
  let stale = [];
  for (const f of HTML) {
    const p = path.join(root, f), html = fs.readFileSync(p, 'utf8'), next = replaceBlock(html, block, f);
    if (next !== html) { if (check) stale.push(f); else fs.writeFileSync(p, next); }
  }
  const docPath = path.join(root, 'docs/patches.md');
  if ((fs.existsSync(docPath) ? fs.readFileSync(docPath, 'utf8') : '') !== docs) { if (check) stale.push('docs/patches.md'); else fs.writeFileSync(docPath, docs); }
  if (check && stale.length) { console.error(`patches: out of date: ${stale.join(', ')} — edit legacy/patches/*.js and run node tools/patches.mjs`); return 1; }
  console.log(`patches: ${patches.length} (${patches.filter(p => p.layer === 'shell').length} shell)${check ? ', up to date' : ', written'}`);
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main());
