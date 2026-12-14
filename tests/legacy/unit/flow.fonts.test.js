// module: designs:flowchart — FQ12 (flowchart audit 2026-12-14; user: A, as PQ22): the flowchart editor measured and drew
// with the computer's fonts and never used the embedded Source Han Sans TC, so line breaks depended on the computer; the
// exported SVG carried no font and kept the canvas's role. (The downloaded SVG with its fonts and <title> is in the
// flowchart golden.)
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('FQ12 the flowchart uses the embedded font', () => {
  let app, fl;
  beforeAll(async () => {
    app = await openApp(); await app.createProject('flowchart', { examples: true });
    fl = app.page.frame({ name: 'af2-flow-frame' });
    await fl.waitForFunction(() => !!window.__flow && [...document.fonts].some(f => /Source Han/.test(f.family) && f.status === 'loaded'));
  });
  afterAll(async () => { await app?.close(); });

  it('the page and the drawing name Source Han Sans TC first, and its faces are loaded', async () => {
    const r = await fl.evaluate(() => ({
      body: getComputedStyle(document.body).fontFamily.split(',')[0].trim(),
      text: document.querySelector('.fl-node text').getAttribute('font-family').split(',')[0],
      faces: [...document.fonts].filter(f => /Source Han/.test(f.family)).map(f => f.status),
    }));
    expect(r.body).toBe('"Source Han Sans TC"');
    expect(r.text).toBe('"Source Han Sans TC"');
    expect(r.faces.length).toBeGreaterThan(0);
    expect(r.faces.every(s => s === 'loaded')).toBe(true);
  });

  it('the exported drawing is an image, not the canvas', async () => {
    const head = await fl.evaluate(() => window.__flow.svg().slice(0, 40));
    expect(head).toMatch(/^<svg role="img" viewBox=/);
  });
});
