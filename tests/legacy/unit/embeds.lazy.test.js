// OPT3: All @embed tool/editor HTMLs are stored in inert script tags (zero startup JS parsing) and read on first open.
// AV1: as plain text (<script type="text/plain">), no longer gzip + base64 (the company antivirus blocked the decoding).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import { openApp } from '../../helpers/load-app.js';

// one per @embed line in the patch files (11 since TB12 added the LCD bandwidth app)
const EMBEDS = fs.readdirSync('legacy/patches').filter(f => f.endsWith('.js')).reduce((n, f) => n + (fs.readFileSync(`legacy/patches/${f}`, 'utf8').match(/^ \* @embed /gm) || []).length, 0);

describe('lazy embedded tools', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('stores all embeds as inert text/plain blocks so <script id="v2-fix"> contains zero raw tool HTML', () => {
    const html = fs.readFileSync('legacy/app.zh-Hant.html', 'utf8');
    const v2Start = html.lastIndexOf('<script id="v2-fix">');
    const v2Code = html.slice(v2Start);
    expect(v2Code.length).toBeLessThan(1200000); // down from >2.1 MB
    expect(v2Code).not.toContain('const PATTERN_TOOL_HTML=');
    expect(v2Code).not.toContain('const GAMMA_TUNER_HTML=');
    expect(v2Code).not.toContain('const FISH_HTML=');
    const embedTags = html.match(/<script type="text\/plain" data-af-embed="[A-Z0-9_]+">/g) || [];
    expect(embedTags.length).toBe(EMBEDS);
    expect(html).not.toContain('application/octet-stream" data-af-embed');
  });

  it('reads zero tools at cold startup and each tool lazily on first open', async () => {
    const before = await app.eval(() => ({
      names: window.afEmbeds.names(),
      loaded: window.afEmbeds.loaded()
    }));
    expect(before.names.length).toBe(EMBEDS);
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

  it('AV1: every embed reads back exactly as its legacy/tools page', async () => {
    const want = {};
    for (const f of fs.readdirSync('legacy/patches')) {
      for (const m of fs.readFileSync('legacy/patches/' + f, 'utf8').matchAll(/@embed\s+([A-Z0-9_]+)\s+(\S+)/g)) want[m[1]] = fs.readFileSync(m[2], 'utf8');
    }
    expect(Object.keys(want).length).toBe(EMBEDS);
    const got = await app.eval(async names => { const out = {}; for (const n of names) out[n] = await window.afEmbeds.load(n); return out; }, Object.keys(want));
    for (const [name, text] of Object.entries(want)) expect(got[name] === text, name).toBe(true);
  });
});
