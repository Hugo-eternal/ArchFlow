#!/usr/bin/env node
// v2-fix AX7e: check the PowerPoint export (legacy/patches/79c-pptx-export.js) outside the test suite.
// For each case it writes, in the output folder (default test-results/pptx-check, ignored by git):
//   <case>.pptx      the file the export dialog downloads (window.afPptx.build)
//   <case>-app.png   the app's own PNG export of the same design, for comparison
//   <case>-lo.png    LibreOffice's rendering of the .pptx (soffice + pdftoppm), when installed
// and a report.html with the two pictures side by side and what python-pptx reads (shape kinds, groups and their
// parts, texts, shapes outside the slide). Not part of v2:check: it needs python-pptx and LibreOffice, which CI and
// most machines do not have; each step that is missing is skipped with a note.
//   node tools/pptx-check.mjs                 the three templates (car, power tree, starter) and a stress case
//   node tools/pptx-check.mjs --frame         the same with the slide frame on (16:9, actual size)
//   node tools/pptx-check.mjs --json a.json   a saved project (its active design)
//   options: --out DIR, --locale en, --only car,stress
// LibreOffice draws Chinese only with a CJK font installed (fc-list :lang=zh); without one the texts show as boxes.
// Exit code 1 when a file does not open in python-pptx or a shape lies outside the slide.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { openApp } from '../tests/helpers/load-app.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(opt('--out', 'test-results/pptx-check')), LOCALE = opt('--locale', 'zh-Hant'), JSON_FILE = opt('--json', null);
const FRAME = args.includes('--frame'), ONLY = opt('--only', null)?.split(',');
fs.mkdirSync(OUT, { recursive: true });

// cases: a template on the (hidden) engine start screen, as the shell creates it; stress adds the AX7c elements
const PICK = (i) => `async () => { const c = [...document.querySelectorAll('#startScreen .af-template-choice')];
  (${JSON.stringify(i)} === 'starter' ? c.find(b => b.classList.contains('af16-simple')) : c.filter(b => !b.classList.contains('af16-simple'))[${JSON.stringify(i)}]).click();
  createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 600)); select(null); }`;
const STRESS = `async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), ns = model.nodes;
  const x0 = Math.min(...ns.map(n => n.x)) - 30, y0 = Math.min(...ns.map(n => n.y)) - 50, left = ns.filter(n => n.x < x0 + 400);
  model.afFrames = [{ id: 'frK', title: 'Area', x: x0, y: y0, w: Math.max(...left.map(n => n.x + n.w)) + 20 - x0, h: Math.max(...left.map(n => n.y + n.h)) + 20 - y0, style: 'dash', color: 'teal' }];
  const e = model.edges.find(e => e.kind !== 'power'); if (e) window.afSetWireLines(e.id, 3);
  render(); commit(); await wait(100); window.afLineHops?.set(true); localStorage.setItem('archflow-export-legend', '1');
  const v = document.getElementById('view').getBoundingClientRect();
  window.afLib.insert('res', { x: v.right - 120, y: v.bottom - 80 }); await wait(80);
  window.afLib.insert('blk_lcd', { x: v.right - 260, y: v.top + 120 }); await wait(150); select(null); render(); await wait(150); }`;
let cases = JSON_FILE ? [{ name: path.basename(JSON_FILE, '.json'), json: fs.readFileSync(JSON_FILE, 'utf8') }]
  : [{ name: 'car', setup: [PICK(1)] }, { name: 'power', setup: [PICK(0)] }, { name: 'starter', setup: [PICK('starter')] }, { name: 'stress', setup: [PICK(1), STRESS] }];
if (ONLY) cases = cases.filter((c) => ONLY.includes(c.name));

const have = (cmd, a = ['--version']) => spawnSync(cmd, a, { stdio: 'ignore' }).status === 0;
const PY = have('python3', ['-c', 'import pptx']), LO = have('soffice') && have('pdftoppm', ['-v']);
const notes = [];
if (!PY) notes.push('python-pptx not found (pip install python-pptx): the shape summary is skipped.');
if (!LO) notes.push('LibreOffice (soffice) or pdftoppm not found: the LibreOffice rendering is skipped.');
else if (!spawnSync('fc-list', [':lang=zh'], { encoding: 'utf8' }).stdout?.trim()) notes.push('No CJK font installed: LibreOffice shows Chinese as boxes.');

const toB64 = `async (blob) => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }`;
const results = [];
for (const c of cases) {
  const app = await openApp({ locale: LOCALE });
  try {
    if (c.json) {   // opened as the 開啟 button does (the hidden #file input); its questions are accepted
      const ok = async (d) => d.accept(); app.page.on('dialog', ok);
      await app.page.setInputFiles('#file', { name: c.name + '.json', mimeType: 'application/json', buffer: Buffer.from(c.json) });
      await app.page.waitForTimeout(900); app.page.off('dialog', ok); await app.eval(() => select(null));
    }
    else { await app.createProject('function'); for (const s of c.setup) await app.page.evaluate((src) => (0, eval)('(' + src + ')')(), s); }
    if (FRAME) await app.eval(async () => { window.afSlide.set({ on: true, ratio: '16:9' }); await new Promise(r => setTimeout(r, 150)); });
    const files = await app.page.evaluate(async ([b64src]) => {
      const b64 = (0, eval)('(' + b64src + ')');
      const pptx = await b64(await window.afPptx.build());
      // the PNG export at 2×, captured from the download
      let png = null; const keep = window.downloadBlob; window.downloadBlob = (blob) => { png = blob; };
      try { await exportDiagram('png', 2, false); } finally { window.downloadBlob = keep; }
      return { pptx, png: png ? await b64(png) : null };
    }, [toB64]);
    fs.writeFileSync(path.join(OUT, c.name + '.pptx'), Buffer.from(files.pptx, 'base64'));
    if (files.png) fs.writeFileSync(path.join(OUT, c.name + '-app.png'), Buffer.from(files.png, 'base64'));
    results.push({ name: c.name, errors: app.errors.slice() });
  } catch (e) { results.push({ name: c.name, errors: [String(e?.message || e)] }); } finally { await app.close(); }
}

// python-pptx: what PowerPoint will see
const PY_SUMMARY = String.raw`
import json, sys
from pptx import Presentation
from pptx.util import Emu
out = {}
for f in sys.argv[1:]:
    try:
        p = Presentation(f); s = p.slides[0]; W, H = p.slide_width, p.slide_height
        kinds, groups, texts, outside = {}, [], [], []
        def walk(sh, top):
            k = str(sh.shape_type).split(' ')[0]; kinds[k] = kinds.get(k, 0) + 1
            if top and (sh.left < -12700 or sh.top < -12700 or sh.left + sh.width > W + 12700 or sh.top + sh.height > H + 12700): outside.append(sh.name)
            if sh.has_text_frame and sh.text_frame.text.strip(): texts.append(sh.text_frame.text.replace('\n', ' / '))
            if k == 'GROUP':
                if top: groups.append([sh.name, [c.name for c in sh.shapes]])
                for c in sh.shapes: walk(c, False)
        for sh in s.shapes: walk(sh, True)
        out[f] = {'size': [W / 360000, H / 360000], 'kinds': kinds, 'groups': groups, 'texts': texts, 'outside': outside}
    except Exception as e:
        out[f] = {'error': str(e)}
print(json.dumps(out, ensure_ascii=False))
`;
const pptxFiles = results.map((r) => path.join(OUT, r.name + '.pptx')).filter((f) => fs.existsSync(f));
let summary = {};
if (PY && pptxFiles.length) summary = JSON.parse(execFileSync('python3', ['-c', PY_SUMMARY, ...pptxFiles], { encoding: 'utf8' }));
if (LO && pptxFiles.length) {
  spawnSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', OUT, ...pptxFiles], { stdio: 'ignore', timeout: 300000 });
  for (const r of results) { const pdf = path.join(OUT, r.name + '.pdf'); if (fs.existsSync(pdf)) spawnSync('pdftoppm', ['-png', '-r', '96', '-singlefile', pdf, path.join(OUT, r.name + '-lo')]); }
}

// report
let bad = false;
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const rows = results.map((r) => {
  const s = summary[path.join(OUT, r.name + '.pptx')] || {}, img = (f) => fs.existsSync(path.join(OUT, f)) ? `<img src="${f}" alt="${f}">` : '<p class="miss">—</p>';
  if (s.error || s.outside?.length || r.errors.length) bad = true;
  const line = `${r.name}: ${s.error ? 'ERROR ' + s.error : s.size ? `${s.size.map((v) => v.toFixed(2)).join(' × ')} cm, ${JSON.stringify(s.kinds)}${s.outside.length ? ', OUTSIDE ' + s.outside.join(', ') : ''}` : 'written'}${r.errors.length ? ', page errors: ' + r.errors.join(' ; ') : ''}`;
  console.log(line);
  return `<section><h2>${esc(r.name)}</h2><p>${esc(line)}</p><div class="pair"><figure>${img(r.name + '-app.png')}<figcaption>App (PNG export)</figcaption></figure><figure>${img(r.name + '-lo.png')}<figcaption>.pptx in LibreOffice</figcaption></figure></div>` +
    (s.groups ? `<details><summary>Groups (${s.groups.length}) and texts (${s.texts.length})</summary><ul>${s.groups.map(([n, p]) => `<li><b>${esc(n)}</b>: ${esc(p.join(', '))}</li>`).join('')}</ul><p>${s.texts.map(esc).join(' · ')}</p></details>` : '') + '</section>';
});
fs.writeFileSync(path.join(OUT, 'report.html'), `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>PowerPoint export check</title><style>body{font:14px system-ui,sans-serif;margin:24px;color:#1f2d3d}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0;border:1px solid #d5dee7;padding:8px}img{width:100%;height:auto}figcaption{color:#5f6c77;margin-top:4px}.miss{color:#8a96a1}section{margin-bottom:32px}</style><h1>PowerPoint export check</h1>${notes.map((n) => `<p>${esc(n)}</p>`).join('')}${rows.join('')}</html>`);
for (const n of notes) console.log('note:', n);
console.log('report:', path.join(OUT, 'report.html'));
process.exit(bad ? 1 : 0);
