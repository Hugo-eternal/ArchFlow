// module: io — AQ4: control characters (Word's Shift+Enter pastes U+000B into a name field) are not allowed in XML,
// so every export (SVG, PNG, .pptx) failed with a raw JS error, and the file kept the character so it never exported
// again. commit() now strips them from the model (tab, line feed and carriage return stay) and opening a file cleans
// them too.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ4 control characters in names', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { name: 'T', examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('a name with U+000B is cleaned on commit and the SVG export is valid XML', async () => {
    const r = await app.eval(async () => {
      const n = model.nodes[1]; n.title = '微控\u000b制器'; n.ports[0].name = 'P\u0001A'; model.edges[0].name = 'S\u001fIG';
      (model.texts ??= []).push({ id: 'xctl', text: 'a\u000bb\nc\td', x: 0, y: -120, w: 180, size: 16, color: '#243e5d', bold: false, italic: false });
      render(); commit();
      const text = exportSvgDocument(false).source;
      const bad = !!new DOMParser().parseFromString(text, 'image/svg+xml').querySelector('parsererror');
      return { title: n.title, pin: n.ports[0].name, wire: model.edges[0].name, text: model.texts.at(-1).text, bad, json: /\\u000b/.test(past.at(-1)) };
    });
    expect(r).toEqual({ title: '微控制器', pin: 'PA', wire: 'SIG', text: 'ab\nc\td', bad: false, json: false });
  });

  it('a .pptx with such a name is well-formed', async () => {
    const r = await app.eval(async () => {
      model.nodes[2].title = 'B\u000bLE'; render(); commit();
      const blob = await window.afPptx.build();
      return { ok: blob.size > 0, title: model.nodes[2].title };
    });
    expect(r).toEqual({ ok: true, title: 'BLE' });
  });

  it('opening a file that holds control characters cleans them', async () => {
    const r = await app.eval(() => {
      const raw = JSON.parse(JSON.stringify(projectData().designs[0].diagram));
      raw.nodes[0].title = 'A\u000bB'; raw.nodes[0].ports[0].name = 'X\u0002Y'; raw.edges[0].name = 'E\u000cF';
      raw.texts = [{ id: 'xt1', text: 'q\u000br', x: 0, y: 0, w: 100, size: 14 }];
      const c = validateDiagram(raw);
      return [c.nodes[0].title, c.nodes[0].ports[0].name, c.edges[0].name, c.texts[0].text];
    });
    expect(r).toEqual(['AB', 'XY', 'EF', 'qr']);
  });

  // AQ27: cutting a name at its length limit could split an emoji and store half of it ("\ud83d"), which the .pptx
  // showed as � (and a lone half is not valid XML text). Cuts never end on half a character, and commit / opening a
  // file drop lone halves.
  it('AQ27: names are cut without splitting an emoji; lone halves are dropped', async () => {
    const r = await app.eval(() => {
      const lone = s => /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(s);
      const n = model.nodes[1], p = n.ports[0];
      afRenamePin(p, 'x'.repeat(39) + '😀');
      n.title = 'y'.repeat(199) + '🔋'; model.edges[0].name = 'z\udc00'; render(); commit();
      const raw = JSON.parse(JSON.stringify(projectData().designs[0].diagram));
      raw.nodes[0].title = 'w'.repeat(199) + '🔋'; raw.edges[0].name = '\ud83d';
      const c = validateDiagram(raw);
      return { pin: p.name, title: n.title, wire: model.edges[0].name, loaded: [c.nodes[0].title.length, c.edges[0].name],
        json: /\\ud[89a-f]/i.test(past.at(-1)), any: [p.name, n.title, c.nodes[0].title].some(lone), cut: afCut('ab😀', 3) };
    });
    expect(r).toEqual({ pin: 'x'.repeat(39), title: 'y'.repeat(199), wire: 'z', loaded: [199, ''], json: false, any: false, cut: 'ab' });
  });
});

// PQ7 (power-sequence audit 2026-12-14): the power-sequence editor kept U+000B in a row name (pasted from a Word table),
// so its SVG export was invalid XML and PNG / 複製圖片 failed. Every change cleans the document (U+000B and U+000C become a
// space, other control characters go), and opening a file cleans the sequence as AQ4 does for the other designs.
describe('PQ7 control characters in the power sequence', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('sequence', { examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('a typed name with U+000B is cleaned in the editor and the model, and the chart serializes to valid XML', async () => {
    const sq = app.page.frame({ name: 'af2-seq-frame' });
    await sq.waitForFunction(() => !!window.afSeqApi && document.querySelector('.tbl-wrap tbody tr'));
    const name = sq.locator('.tbl-wrap tbody tr:not(.sub)').nth(1).locator('input.cell').first();
    await name.click(); await name.fill('');
    await app.page.keyboard.insertText('KL15\u000bIGN\u0001');
    await name.press('Enter');
    await expect.poll(() => app.eval(() => model.sequence.rails[1].name)).toBe('KL15 IGN');
    const r = await sq.evaluate(() => {
      const svg = new XMLSerializer().serializeToString(document.querySelector('.canvas svg.tl'));
      return { doc: window.afSeqApi.getDoc().rails[1].name, valid: !new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror') };
    });
    expect(r).toEqual({ doc: 'KL15 IGN', valid: true });
  });

  it('opening a file whose sequence holds control characters cleans them', async () => {
    const saved = await app.eval(() => { const p = projectData(); const s = p.designs[0].diagram.sequence; s.name = 'S\u000bQ'; s.rails[0].name = 'A\u000bB'; s.rails[0].note = 'n\u0002o'; return p; });
    app.page.once('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await expect.poll(() => app.eval(() => model.sequence.rails[0].name)).toBe('AB');
    expect(await app.eval(() => [model.sequence.name, model.sequence.rails[0].note])).toEqual(['SQ', 'no']);
    expect(app.errors).toEqual([]);
  });
});

// FQ5 (flowchart audit 2026-12-14): the flowchart kept control characters too: the SVG export was invalid XML and the PNG
// failed without a word. The editor now cleans every document it takes (U+000B and U+000C become a space, other control
// characters go) and opening a file cleans the flowchart in the engine (L556, L557).
describe('FQ5 control characters in the flowchart', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('flowchart', { examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('a pasted step name with U+000B is cleaned in the editor and the model, and the export is valid XML', async () => {
    const fl = app.page.frame({ name: 'af2-flow-frame' });
    await fl.waitForFunction(() => !!window.__flow && !!document.querySelector('.fl-node[data-node="n3"]'));
    await fl.evaluate(() => { const r = document.querySelector('.fl-node[data-node="n3"]').getBoundingClientRect(); document.querySelector('.fl-node[data-node="n3"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); });
    await fl.waitForFunction(() => document.activeElement?.classList.contains('fl-edit'));
    const edit = fl.locator('.fl-edit');
    await edit.fill('');
    await app.page.keyboard.insertText('VDD\u000bON\u0007');
    await edit.press('Enter');
    await expect.poll(() => app.eval(() => model.flowchart.nodes.find(n => n.id === 'n3').text)).toBe('VDD ON');
    const r = await fl.evaluate(() => {
      const svg = window.__flow.svg();
      return { doc: window.__flow.doc().nodes.find(n => n.id === 'n3').text, valid: !new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror') };
    });
    expect(r).toEqual({ doc: 'VDD ON', valid: true });
  });

  it('opening a file whose flowchart holds control characters cleans them', async () => {
    const saved = await app.eval(() => { const p = projectData(); const f = p.designs[0].diagram.flowchart; f.title = 'T\u000bQ'; f.nodes[0].text = 'A\u0001B'; f.edges[0].label = 'y\u0002'; return p; });
    app.page.once('dialog', d => d.accept().catch(() => {}));
    await app.page.setInputFiles('#file', { name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await expect.poll(() => app.eval(() => model.flowchart.nodes[0].text)).toBe('AB');
    expect(await app.eval(() => [model.flowchart.title, model.flowchart.edges[0].label])).toEqual(['TQ', 'y']);
    expect(app.errors).toEqual([]);
  });
});
