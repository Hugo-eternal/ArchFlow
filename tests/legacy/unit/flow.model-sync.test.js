// module: designs:flowchart — FQ31 (flowchart audit 2026-12-14): the editor shows a design after its own cleaning (the
// template after its layout fixes, a blank chart with its line defaults), but the project kept the shell's version until
// the first edit: a new template saved at once kept the older layout, a blank chart saved without lineDefault.
import { describe, it, expect, afterEach } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('FQ31 the project holds what the flowchart editor shows', () => {
  let app;
  afterEach(async () => { await app?.close(); app = null; });
  const editorDoc = async app => {
    const fl = app.page.frame({ name: 'af2-flow-frame' });
    await fl.waitForFunction(() => !!window.__flow && window.__flow.doc().nodes.length >= 0);
    return fl.evaluate(() => window.__flow.doc());
  };

  it('a new template: the saved layout is the one on screen, and the project is not marked changed', async () => {
    app = await openApp(); await app.createProject('flowchart', { examples: true });
    const d = await editorDoc(app);
    await expect.poll(() => app.eval(() => model.flowchart.nodes.find(n => n.id === 'n3')?.w)).toBe(180);
    const m = await app.eval(() => ({ fc: model.flowchart, dirty: projectMeta.dirty }));
    const pick = doc => doc.nodes.map(n => [n.id, n.x, n.y, n.w, n.h].join());
    expect(pick(m.fc)).toEqual(pick(d));
    expect(m.fc.nodes.find(n => n.id === 'n3')).toMatchObject({ w: 180 });   // FC2's width, not the shell's 160
    // writing back is no change of the user's: a saved project stays saved
    const r = await app.eval(doc => { markSaved(); doc.nodes[0].x += 10; const changed = window.afFlowSync(doc, activeDesignId); return { changed, x: model.flowchart.nodes[0].x, dirty: projectMeta.dirty }; }, d);
    expect(r).toEqual({ changed: true, x: d.nodes[0].x + 10, dirty: false });
  });

  it('a blank chart: lineDefault is saved the first time and the title stays empty (it follows the language)', async () => {
    app = await openApp(); await app.createProject('flowchart', { examples: false });
    await editorDoc(app);
    await expect.poll(() => app.eval(() => !!model.flowchart.lineDefault)).toBe(true);
    const m = await app.eval(() => ({ fc: model.flowchart, dirty: projectMeta.dirty }));
    expect(m.fc.lineDefault).toBeTruthy();
    expect(m.fc.title).toBe('');
  });
});
