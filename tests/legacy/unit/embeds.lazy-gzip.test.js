// OPT3: All 10 @embed tool/editor HTMLs are stored as gzip-compressed inert octet-stream script tags
// (zero startup JS parsing) and lazily decompressed via DecompressionStream on first open.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import { openApp } from '../../helpers/load-app.js';

describe('lazy gzip decompression for embedded tools', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('stores all 10 embeds as inert octet-stream blocks so <script id="v2-fix"> contains zero raw tool HTML', () => {
    const html = fs.readFileSync('legacy/app.zh-Hant.html', 'utf8');
    const v2Start = html.lastIndexOf('<script id="v2-fix">');
    const v2Code = html.slice(v2Start);
    expect(v2Code.length).toBeLessThan(1200000); // down from >2.1 MB
    expect(v2Code).not.toContain('const PATTERN_TOOL_HTML=');
    expect(v2Code).not.toContain('const GAMMA_TUNER_HTML=');
    expect(v2Code).not.toContain('const FISH_HTML=');
    const embedTags = html.match(/<script type="application\/octet-stream" data-af-embed="[A-Z0-9_]+">/g) || [];
    expect(embedTags.length).toBe(10);
  });

  it('decompresses zero tools at cold startup and decodes each tool lazily on first open', async () => {
    const before = await app.eval(() => ({
      names: window.afEmbeds.names(),
      loaded: window.afEmbeds.loaded()
    }));
    expect(before.names.length).toBe(10);
    expect(before.loaded).toEqual([]);

    // Opening Gamma Tuner decodes ONLY GAMMA_TUNER_HTML
    await app.eval(() => window.afGamma.open());
    await app.page.waitForFunction(() => window.afEmbeds.loaded().includes('GAMMA_TUNER_HTML'), null, { timeout: 5000 });
    const afterGamma = await app.eval(() => ({
      loaded: window.afEmbeds.loaded(),
      srcdocLen: document.querySelector('#v2fGammaScrim iframe')?.srcdoc?.length || 0
    }));
    expect(afterGamma.loaded).toEqual(['GAMMA_TUNER_HTML']);
    expect(afterGamma.srcdocLen).toBeGreaterThan(100000);
    await app.eval(() => window.afGamma.close());

    // Opening Tool Box default tab (pcb-trace) decodes ONLY PCB_TRACE_HTML (not the other 3 toolbox apps)
    await app.eval(() => window.afToolbox.open('pcb-trace'));
    await app.page.waitForFunction(() => window.afEmbeds.loaded().includes('PCB_TRACE_HTML'), null, { timeout: 5000 });
    const afterTb = await app.eval(() => window.afEmbeds.loaded().sort());
    expect(afterTb).toEqual(['GAMMA_TUNER_HTML', 'PCB_TRACE_HTML']);
    await app.eval(() => window.afToolbox.close());
    expect(app.errors).toEqual([]);
  });
});
