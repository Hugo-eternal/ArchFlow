// module: designs:flowchart — FQ17 (flowchart audit 2026-12-14): the Mermaid export changed only " to #quot;; Mermaid reads
// the quoted text as HTML and #…; as a character code, so 「a <f> & g」 lost <f>, 「N <no>」 lost <no> and 「#35;」 became
// 「#」 (checked with mermaid 11 in the audit). # < > are written as #35; #lt; #gt; now.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('FQ17 Mermaid escapes', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('flowchart', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  it('< > # and " are written as Mermaid character codes, in steps and in link labels', async () => {
    const fl = app.page.frame({ name: 'af2-flow-frame' });
    await fl.waitForFunction(() => !!window.afFlowApi);
    const id = await app.eval(() => activeDesignId);
    await fl.evaluate(id => window.afFlowApi.load(id, { title: 'm', lanes: [], nodes: [
      { id: 'a', type: 'process', text: 'a <f> & g', x: 0, y: 0, w: 160, h: 60 },
      { id: 'b', type: 'decision', text: 'line2 #35; 5" ok?', x: 0, y: 100, w: 160, h: 100 }],
    edges: [{ id: 'e', from: 'a', to: 'b', label: 'N <no>' }] }), id);
    await fl.waitForFunction(() => window.__flow.doc().nodes.length === 2);
    const mm = await fl.evaluate(() => window.__flow.mermaid());
    expect(mm).toContain('na["a #lt;f#gt; & g"]');
    expect(mm).toContain('nb{"line2 #35;35; 5#quot; ok?"}');
    expect(mm).toContain('na -->|"N #lt;no#gt;"| nb');
  });
});
