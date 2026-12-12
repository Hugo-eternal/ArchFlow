// module: designs:function — v2-fix AX7 (user 2026-12-12; docs/ax7-pptx-evaluation.md): the export dialog's
// 「PowerPoint（可編輯）」 downloads a .pptx built in the page (window.afPptx.build). AX7a: a valid package — every
// part present, well-formed XML, a 16:9 slide — and the dialog wiring.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';
import { readZip } from '../../helpers/zip-read.js';

const build = (app) => app.eval(async () => { const b = await window.afPptx.build(); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return { b64: btoa(s), type: b.type }; });
const parts = async (app) => { const r = await build(app); return { type: r.type, files: readZip(Buffer.from(r.b64, 'base64')) }; };
// well-formed XML, checked by the browser's parser
const parseErrors = (app, files) => app.eval(list => list.filter(([, x]) => new DOMParser().parseFromString(x, 'application/xml').querySelector('parsererror')).map(([n]) => n), [...files].filter(([n]) => /\.(xml|rels)$/.test(n)).map(([n, b]) => [n, b.toString('utf8')]));

describe('PowerPoint export (AX7)', () => {
  let app;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('function');
    await app.eval(async () => { const choices = [...document.querySelectorAll('#startScreen .af-template-choice')].filter(b => !b.classList.contains('af16-simple'));
      choices[1].click(); createWorkspaceProject('function', 'T', true); await new Promise(r => setTimeout(r, 500)); select(null); });
  });
  afterAll(async () => { await app?.close(); });

  it('AX7a: a complete package with well-formed parts and a 16:9 slide', async () => {
    const { type, files } = await parts(app);
    expect(type).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
    for (const n of ['[Content_Types].xml', '_rels/.rels', 'docProps/core.xml', 'docProps/app.xml', 'ppt/presentation.xml', 'ppt/_rels/presentation.xml.rels', 'ppt/slideMasters/slideMaster1.xml', 'ppt/slideMasters/_rels/slideMaster1.xml.rels', 'ppt/slideLayouts/slideLayout1.xml', 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', 'ppt/slides/slide1.xml', 'ppt/slides/_rels/slide1.xml.rels', 'ppt/theme/theme1.xml'])
      expect(files.has(n), n).toBe(true);
    expect(await parseErrors(app, files)).toEqual([]);
    expect(files.get('ppt/presentation.xml').toString()).toContain('<p:sldSz cx="12192000" cy="6858000"/>');
    // every relationship target exists
    for (const [n, b] of files) if (n.endsWith('.rels')) {
      const base = n.replace(/_rels\/[^/]*\.rels$/, ''), targets = [...b.toString().matchAll(/Target="([^"]+)"/g)].map(m => m[1]);
      for (const t of targets) { const full = new URL(t, 'http://x/' + base).pathname.slice(1); expect(files.has(full), n + ' → ' + t).toBe(true); }
    }
  });

  it('AX7a: the dialog offers PowerPoint and downloads a .pptx', async () => {
    const r = await app.eval(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      let got = null; const keep = window.downloadBlob; window.downloadBlob = (blob, name) => { got = { name, type: blob.type, size: blob.size }; };
      try {
        document.getElementById('exportBtn').click(); await wait(100);
        const sel = document.getElementById('exportFormat'), opt = [...sel.options].find(o => o.value === 'pptx');
        sel.value = 'pptx'; sel.dispatchEvent(new Event('change')); await wait(50);
        const ui = { label: document.getElementById('doExport').textContent, scale: document.getElementById('scaleRow').hidden, transparent: document.getElementById('transparentExport').parentElement.hidden, page: document.getElementById('exportPage').parentElement.hidden };
        document.getElementById('doExport').click();
        for (let i = 0; i < 40 && !got; i++) await wait(50);
        const status = document.getElementById('exportStatus').textContent;
        sel.value = 'png'; sel.dispatchEvent(new Event('change')); document.getElementById('exportDialog').close();
        return { option: opt?.textContent, ui, got, status };
      } finally { window.downloadBlob = keep; }
    });
    expect(r.option).toBe('PowerPoint（可編輯）');
    expect(r.ui).toEqual({ label: '下載 PPTX', scale: true, transparent: true, page: true });
    expect(r.got?.name).toMatch(/\.pptx$/);
    expect(r.got?.type).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
    expect(r.status).toContain('PowerPoint');
    expect(app.errors).toEqual([]);
  });
});
