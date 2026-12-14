// module: designs:flowchart — FQ15 (flowchart audit 2026-12-14): FC3 keeps a number and its unit on one line, but an
// opening bracket before the number made it part of a run of other characters, so the English example itself read
// 「Turn on panel VDD (3.3 | V)」; a minus sign and units such as nF, dB and bps broke too.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('FQ15 numbers and units after a bracket stay together', () => {
  let app, fl;
  beforeAll(async () => {
    app = await openApp({ locale: 'en' }); await app.createProject('flowchart', { examples: true });
    fl = app.page.frame({ name: 'af2-flow-frame' });
    await fl.waitForFunction(() => !!window.__flow && document.querySelectorAll('.fl-node').length > 10);
  });
  afterAll(async () => { await app?.close(); });
  const lines = text => fl.evaluate(text => {
    const g = [...document.querySelectorAll('.fl-node')].find(g => g.textContent.replace(/\s+/g, ' ').includes(text.split(' ')[0]) && [...g.querySelectorAll('tspan')].map(t => t.textContent).join(' ').replace(/\s+/g, ' ') === text);
    return g ? [...g.querySelectorAll('tspan')].map(t => t.textContent) : null;
  }, text);

  it('the English example keeps (3.3 V) and (~35 ms) whole', async () => {
    for (const [text, unit] of [['Turn on panel VDD (3.3 V)', '(3.3 V)'], ['Wait 2 frames (~35 ms)', '(~35 ms)']]) {
      const l = await lines(text);
      expect(l, text).not.toBeNull();
      expect(l.some(x => x.includes(unit)), JSON.stringify(l)).toBe(true);
    }
  });

  it('a minus sign and the added units stay with their number at any width', async () => {
    const id = await app.eval(() => activeDesignId);
    const texts = ['Range -40 °C to 85 °C', 'Range −40 °C to 85 °C', 'Check that 100 nF is discharged', 'At least 3 dB lower', 'Set 115200 bps first', 'Wait 2 小時 then measure'];
    await fl.evaluate(([id, texts]) => window.afFlowApi.load(id, { title: 'u', lanes: [], edges: [],
      nodes: texts.flatMap((t, i) => [100, 120, 140, 160].map((w, k) => ({ id: `t${i}_${k}`, type: 'process', text: t, x: 40 + k * 200, y: 40 + i * 140, w, h: 120 }))) }), [id, texts]);
    await fl.waitForFunction(() => document.querySelectorAll('.fl-node').length === 24);
    const bad = await fl.evaluate(() => [...document.querySelectorAll('.fl-node')].flatMap(g => {
      const l = [...g.querySelectorAll('tspan')].map(t => t.textContent.trim());
      // a line ending in a number whose next line starts with its unit
      return l.slice(1).some((x, i) => /[-−]?\d$/.test(l[i]) && /^(°C|nF|dB|bps|小時)/.test(x)) || l.some(x => /^[-−]$/.test(x)) ? [l] : [];
    }));
    expect(bad).toEqual([]);
  });
});
