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
