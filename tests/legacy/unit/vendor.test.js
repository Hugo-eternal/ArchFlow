// module: designs:sequence, designs:flowchart, tools:bom, tools:edid, tools:hex, tools:pattern
// — vendor/ holds exactly what V2.10.1 injects into its editor / tool iframes (step 3.5).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import { openApp } from '../../helpers/load-app.js';

const read = f => fs.readFileSync(`vendor/${f}`, 'utf8');
const srcdocOf = (app, selector) => app.eval(sel => document.querySelector(sel)?.srcdoc ?? null, selector);

describe('vendor files match the running V2.10.1 app', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  for (const [type, dir, frame] of [['sequence', 'sequence-editor', '#af2-seq-frame'], ['flowchart', 'flowchart-editor', '#af2-flow-frame']]) {
    it(`${type} editor iframe = vendor/${dir}/style.css + bundle.js`, async () => {
      await app.createProject(type);
      await app.page.waitForTimeout(800);
      const doc = await srcdocOf(app, frame);
      // v2-fix FC1–FC4 patch the flowchart editor's source as the frame is inserted (FRAME_SRC_FIXES, 39c-frame-clipboard.js),
      // and AC2 its stylesheet (power sequence: table hint colour): the frame holds vendor/ with exactly those fixes applied
      const style = await app.eval(([id, src]) => window.afFrameClipboard.apply(id, src), [frame.slice(1), read(`${dir}/style.css`)]);
      expect(doc).toContain(`<style>${style}</style>`);
      if (type === 'sequence') expect(style).not.toBe(read(`${dir}/style.css`));
      const bundle = await app.eval(([id, src]) => window.afFrameClipboard.apply(id, src), [frame.slice(1), read(`${dir}/bundle.js`)]);
      expect(doc).toContain(`<div id="root"></div><script>${bundle}</script></body></html>`);
    });
  }

});

describe('vendor tool pages match the running V2.10.1 app', () => {
  let app;
  // tool buttons live on the start screen, so no project is created here
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  for (const [label, file] of [['RSI BOM Converter', 'rsi-bom'], ['EDID Generator', 'tools/edid.html'], ['Hex/Bin Editor & Compare', 'tools/hex.html'], ['Pattern Generator', 'tools/pattern.html']]) {
    it(`${label} iframe = vendor/${file}`, async () => {
      await app.page.getByRole('button', { name: label }).first().click({ timeout: 10000 });
      await app.page.waitForTimeout(800);
      const doc = await srcdocOf(app, `iframe.af2-tool-frame[title="${label}"]`);
      if (file === 'rsi-bom') {
        expect(doc).toContain(`<style>${read('rsi-bom/style.css')}</style>`);
        expect(doc).toContain(`<script>${read('rsi-bom/bundle.js')}</script>`);
      } else if (file === 'tools/pattern.html') {
        // patched as the frame is inserted (FRAME_SRC_FIXES, hook in 82e-tool-contrast.js): VS15 the group-count colour
        expect(doc).toBe(await app.eval(src => window.afFrameClipboard.apply('pattern-tool', src), read(file)));
        expect(doc).not.toBe(read(file));
      } else if (file === 'tools/edid.html') {
        // v2-fix TL1: the page comes from legacy/tools/edid.html (55a-tool-pages.js), which holds ED1's Intel HEX fixes;
        // vendor/tools/edid.html stays as the V2.10.1 original for reference
        expect(doc).toBe(fs.readFileSync('legacy/tools/edid.html', 'utf8'));
        expect(doc).not.toBe(read(file));
        expect(await app.eval(t => document.querySelector(`iframe.af2-tool-frame[title="${t}"]`)?.getAttribute('allow'), label)).toBe('clipboard-read *; clipboard-write *');
      } else if (file === 'tools/hex.html') {
        // v2-fix HX0: the page now comes from legacy/tools/hex.html (patch 55b-hex-tool.js swaps the srcdoc as the frame is
        // inserted); vendor/tools/hex.html stays as the V2.10.1 original for reference
        expect(doc).toBe(fs.readFileSync('legacy/tools/hex.html', 'utf8'));
        expect(await app.eval(t => document.querySelector(`iframe.af2-tool-frame[title="${t}"]`)?.dataset.v2fHex, label)).toBe('1');
      } else {
        expect(doc).toBe(read(file));
      }
      await app.eval(() => ['afRsiHost', 'afEdidHost', 'afHexHost', 'afPgHost'].forEach(h => window[h]?.close()));
    });
  }
});
