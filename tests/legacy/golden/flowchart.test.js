// module: designs:flowchart — golden: the built-in flowchart example (vendor React editor
// in #af2-flow-frame, data in model.flowchart, see audit §5.2): document, rendered canvas,
// and the three text exports from the editor's export dialog (SVG, Mermaid, .flow.json; a menu before UX19).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { openApp } from '../../helpers/load-app.js';
import { loadGolden, svgStructure, goldenDir, json, missingFrom } from '../../golden/golden.js';

const TYPE = 'flowchart';
const snap = name => path.join(goldenDir(TYPE), '__snapshots__', name);

describe('golden: flowchart design', () => {
  let app, project, frame;
  // Open the export dialog (UX19), choose the format and press its button inside the editor iframe
  // (with the old menu: click the entry whose label starts with it). Anchor downloads and clipboard
  // writes are captured in the iframe itself.
  const runExport = label => app.page.evaluate(async label => {
    const w = [...document.querySelectorAll('iframe')].find(x => x.contentWindow?.afFlowApi).contentWindow;
    const out = { files: [], clipboard: null };
    const blobs = new Map();
    const origCreate = w.URL.createObjectURL, origClick = w.HTMLAnchorElement.prototype.click;
    w.URL.createObjectURL = b => { const u = origCreate.call(w.URL, b); blobs.set(u, b); return u; };
    w.HTMLAnchorElement.prototype.click = function () { if (this.download) out.files.push({ name: this.download, blob: blobs.get(this.href) }); else origClick.call(this); };
    Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: async t => { out.clipboard = t; } } });
    try {
      w.afFlowApi.openExport();
      await new Promise(r => setTimeout(r, 300));
      const dlg = w.document.getElementById('afFlowExport');
      if (dlg?.open) { dlg.querySelector(`[name=afxFormat][value=${label.toLowerCase()}]`).click(); await new Promise(r => setTimeout(r, 100)); }
      const btn = dlg?.open ? dlg.querySelector('.afx-go') : [...w.document.querySelectorAll('button')].find(b => b.offsetParent && b.textContent.trim().startsWith(label));
      if (!btn) throw new Error('export item not found: ' + label);
      btn.click();
      await new Promise(r => setTimeout(r, 600));
    } finally {
      w.URL.createObjectURL = origCreate; w.HTMLAnchorElement.prototype.click = origClick;
    }
    return { clipboard: out.clipboard, files: await Promise.all(out.files.map(async f => ({ name: f.name, text: f.blob ? await f.blob.text() : null }))) };
  }, label);
  const download = async label => {
    const r = await runExport(label);
    expect(r.files.length, label).toBe(1);
    return r.files[0];
  };

  beforeAll(async () => {
    // FC4 prints today's date under the export title: fix the clock to the day the golden was taken
    app = await openApp({ now: new Date(2026, 11, 8, 12, 0, 0) });
    project = await loadGolden(app, TYPE);
    await app.page.waitForTimeout(1200);
    frame = app.page.frameLocator('#af2-flow-frame');
  });
  afterAll(async () => { await app?.close(); });

  it('the fixture has decisions, several shapes and labelled edges', () => {
    const doc = project.designs[0].diagram.flowchart;
    expect(project.designs[0].type).toBe(TYPE);
    expect(new Set(doc.nodes.map(n => n.type)).size).toBeGreaterThan(2);
    expect(doc.nodes.some(n => n.type === 'decision')).toBe(true);
    expect(doc.edges.some(e => e.label)).toBe(true);
  });

  it('loads into the editor without page errors and keeps every saved value', async () => {
    expect(app.errors).toEqual([]);
    const doc = await app.eval(() => model.flowchart);
    // FQ31: the project holds what the editor shows; the fixture is the untouched start-screen example, which the editor
    // lays out again (FC2), so its positions and widths are the editor's: every other saved value is kept
    const shown = await app.page.evaluate(() => [...document.querySelectorAll('iframe')].find(x => x.contentWindow?.__flow).contentWindow.__flow.doc());
    expect(missingFrom(project.designs[0].diagram.flowchart, doc)).toEqual(missingFrom(project.designs[0].diagram.flowchart, shown));
    expect(missingFrom(project.designs[0].diagram.flowchart, doc).every(k => /^\.nodes\.\d+\.[xyw]$/.test(k))).toBe(true);
    expect(doc.nodes.map(n => [n.x, n.y, n.w])).toEqual(shown.nodes.map(n => [n.x, n.y, n.w]));
  });

  it('the rendered canvas matches the golden structurally', async () => {
    const svg = await app.page.evaluate(() => {
      const w = [...document.querySelectorAll('iframe')].find(x => x.contentWindow?.afFlowApi).contentWindow;
      return new w.XMLSerializer().serializeToString(w.document.querySelector('svg.fl-svg'));
    });
    await expect(json(await svgStructure(app, svg))).toMatchFileSnapshot(snap('canvas.svg.json'));
  });

  it('SVG export matches the golden', async () => {
    const d = await download('SVG');
    expect(d.name).toMatch(/\.svg$/);
    await expect(json(await svgStructure(app, d.text))).toMatchFileSnapshot(snap('export.svg.json'));
    // FQ12: the download carries the app's font (afSvgFonts); its test URL depends on the machine's temp folder
    await expect(d.text.replace(/url\("file:[^"]*"\)/g, 'url("<embedded font>")')).toMatchFileSnapshot(snap('export.svg'));
  });

  it('.flow.json export matches the golden', async () => {
    const d = await download('JSON');
    expect(d.name).toMatch(/\.flow\.json$/);
    const data = JSON.parse(d.text);
    expect(data.app).toBe('archflow-flow');
    await expect(json(data)).toMatchFileSnapshot(snap('export.flow.json'));
  });

  it('Mermaid export matches the golden', async () => {
    const { clipboard: text } = await runExport('Mermaid');
    expect(text).toMatch(/^(---\ntitle: .*\n---\n)?(flowchart|graph)/);   // FQ27: the chart title in front matter first
    await expect(text).toMatchFileSnapshot(snap('export.mmd'));
  });
});
