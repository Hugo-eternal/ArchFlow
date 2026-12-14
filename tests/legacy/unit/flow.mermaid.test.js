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
    expect(mm).toContain('n0["a #lt;f#gt; & g"]');                       // FQ27: ids by position
    expect(mm).toContain('n1{"line2 #35;35; 5#quot; ok?"}');
    expect(mm).toContain('n0 -->|"N #lt;no#gt;"| n1');
  });

  // FQ27 (flowchart audit 2026-12-14): ids were the step ids without anything but letters, digits and _: a-1 and a1 were
  // one Mermaid node (their link a loop), Chinese ids all became n, lanes L2 and L-2 one subgraph; no title, no colours
  it('ids come from the position, so different steps and lanes never share one; the title and colours are kept', async () => {
    const fl = app.page.frame({ name: 'af2-flow-frame' });
    const id = await app.eval(() => activeDesignId);
    await fl.evaluate(id => window.afFlowApi.load(id, { title: 'Power "on" flow', lanes: [{ id: 'L2', title: 'MCU', w: 300 }, { id: 'L-2', title: 'Panel', w: 300 }], nodes: [
      { id: 'a-1', type: 'process', text: 'one', x: 20, y: 60, w: 160, h: 60, lane: 'L2' },
      { id: 'a1', type: 'process', text: 'two', x: 320, y: 60, w: 160, h: 60, lane: 'L-2', color: 'rose' },
      { id: '開始', type: 'terminator', text: 'start', x: 20, y: 300, w: 140, h: 40 },
      { id: '結束', type: 'terminator', text: 'end', x: 320, y: 300, w: 140, h: 40 }],
    edges: [{ id: 'e1', from: 'a-1', to: 'a1' }, { id: 'e2', from: '開始', to: '結束' }] }), id);
    await fl.waitForFunction(() => window.__flow.doc().nodes.length === 4);
    const mm = await fl.evaluate(() => window.__flow.mermaid());
    expect(mm.startsWith('---\ntitle: "Power \\"on\\" flow"\n---\nflowchart TD\n')).toBe(true);
    expect(mm).toContain('subgraph L0["MCU"]');
    expect(mm).toContain('subgraph L1["Panel"]');
    expect(mm).toContain('  n0 --> n1');
    expect(mm).toContain('  n2 --> n3');
    expect(mm).toContain('style n1 fill:#FBEBEE,stroke:#A3404F');           // its own colour (rose)
    expect(mm).toMatch(/style n2 fill:#E6F3EF,stroke:#2F7A66/);            // a terminator's colour (teal)
  });
});
