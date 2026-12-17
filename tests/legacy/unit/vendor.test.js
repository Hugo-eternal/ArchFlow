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

  for (const [label, file] of [['RSI BOM Converter', 'tools/rsi-bom.html'], ['EDID Generator', 'tools/edid.html'], ['Hex/Bin Editor & Compare', 'tools/hex.html'], ['Pattern Generator', 'tools/pattern.html']]) {
    it(`${label} iframe = vendor/${file}`, async () => {
      await app.page.getByRole('button', { name: label }).first().click({ timeout: 10000 });
      await app.page.waitForTimeout(800);
      const doc = await srcdocOf(app, `iframe.af2-tool-frame[title="${label}"]`);
      if (file === 'tools/rsi-bom.html') {
        // v2-fix RB3: the rebuilt page (legacy/tools/rsi-bom.html), with the App's fonts like the original; it keeps
        // the original's stylesheet (vendor/rsi-bom/style.css stays as the V2.10.1 original for reference)
        const fonts = await app.eval(() => document.getElementById('af2-fonts')?.textContent || '');
        expect(doc).toBe(fs.readFileSync('legacy/' + file, 'utf8').replace('<head>', `<head><style>${fonts}</style>`));
        expect(doc).toContain(read('rsi-bom/style.css').trim());
        expect(doc).not.toContain(read('rsi-bom/bundle.js').slice(0, 200)); // no React bundle
        expect(await app.eval(t => document.querySelector(`iframe.af2-tool-frame[title="${t}"]`)?.getAttribute('allow'), label)).toMatch(/^clipboard-read \*; clipboard-write \*/);
      } else if (file.startsWith('tools/')) {
        // v2-fix HX0 / TL1–TL3: the page comes from legacy/tools/ (55a-tool-pages.js); legacy/tools/edid.html holds ED1's
        // Intel HEX fixes, pattern.html VS15's group-count colour, hex.html the HX series; vendor/tools/ stays as the
        // V2.10.1 original for reference. FP4: with the App's fonts, as the RSI BOM page
        const fonts = await app.eval(() => document.getElementById('af2-fonts')?.textContent || '');
        expect(doc).toBe(fs.readFileSync('legacy/' + file, 'utf8').replace('<head>', `<head><style>${fonts}</style>`));
        expect(doc).not.toBe(read(file));
        expect(await app.eval(t => document.querySelector(`iframe.af2-tool-frame[title="${t}"]`)?.getAttribute('allow'), label)).toMatch(/^clipboard-read \*; clipboard-write \*/);
      } else {
        expect(doc).toBe(read(file));
      }
      await app.eval(() => ['afRsiHost', 'afEdidHost', 'afHexHost', 'afPgHost'].forEach(h => window[h]?.close()));
    });
  }
});

// v2-fix TL4: the engine no longer holds the tool pages as escaped strings (mg, vg, xg; about 4,400 lines); the shell's
// G4 asks 55a-tool-pages.js (window.afToolPages) for the pages in legacy/tools/. RB3: nor the RSI BOM Converter's
// bundle and stylesheet (fg, gg; 226 lines) and their page builder
describe('tool pages are not duplicated in the engine', () => {
  for (const f of ['legacy/app.zh-Hant.html', 'legacy/app.en.html'])
    it(f, () => {
      const src = fs.readFileSync(f, 'utf8');
      expect(src).not.toMatch(/var (mg|vg|xg)=`<!doctype html>/i);
      expect(src).not.toMatch(/var fg='|var gg=`|\$\{fg\}/);
      expect(src).toContain('G4={bom:()=>window.afToolPages?.page("RSI BOM Converter")??"",');
      expect(src).toContain('hex:()=>window.afToolPages?.page("Hex/Bin Editor & Compare")??""');
    });
});
